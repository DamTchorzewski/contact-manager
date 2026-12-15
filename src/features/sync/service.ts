import { liveQuery } from "dexie";
import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type Auth,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  initializeFirestore,
  memoryLocalCache,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  getDocs,
  type Firestore,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/db/db";
import { TRASH_DAYS } from "@/db/trash";
import type { Contact } from "@/domain/contact";
import { contactInputSchema } from "@/domain/schema";
import { deriveFields } from "@/domain/contactList";
import { base64ToBlob, blobToBase64 } from "@/lib/download";
import { store } from "@/store";
import { signedIn, signedOut, syncStatusChanged } from "@/store/syncSlice";
import { firebaseConfig, SYNC_FLAG } from "./config";
import {
  collections,
  contactToRemote,
  groupToRemote,
  interactionFromRemote,
  interactionToRemote,
  resolve,
  stripUndefined,
  type CollectionName,
  type RemoteAvatar,
} from "./records";

/**
 * The optional sync (ADR 0004), loaded as its own chunk only after the user turns it on. Dexie stays the one local
 * copy: records with `dirty = 1` are pushed to `users/{uid}/{collection}/{id}`, remote changes come back through a
 * snapshot query on `syncedAt` (the server time of the write) and the later edit wins per record.
 */

const EMAIL_KEY = "cm.signInEmail";
const BATCH = 400;
const DAY_MS = 24 * 60 * 60 * 1000;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let firestore: Firestore | null = null;
let stopSync: (() => void) | null = null;

function init(): { auth: Auth; firestore: Firestore } {
  if (auth && firestore) return { auth, firestore };
  const config = firebaseConfig();
  if (!config) throw new Error("sync is not configured in this build");
  app = initializeApp(config);
  auth = initializeAuth(app, {
    persistence: indexedDBLocalPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  // Dexie is the local copy: Firestore keeps nothing on disk
  firestore = initializeFirestore(app, { localCache: memoryLocalCache() });
  return { auth, firestore };
}

/** Starts listening to the sign-in state; resumes the sync of a signed-in user. Safe to call more than once. */
export async function startSync(): Promise<void> {
  const { auth } = init();
  if (isSignInWithEmailLink(auth, location.href)) await completeEmailLink();
  onAuthStateChanged(auth, (user) => {
    stopSync?.();
    stopSync = null;
    if (!user) {
      store.dispatch(signedOut());
      return;
    }
    localStorage.setItem(SYNC_FLAG, "1");
    store.dispatch(signedIn(user.email));
    void run(user.uid);
  });
}

export async function signInWithGoogle(): Promise<void> {
  const { auth } = init();
  await signInWithPopup(auth, new GoogleAuthProvider());
}

/** Sends a one-time sign-in link; the link opens the settings page, which completes the sign-in. */
export async function sendEmailLink(email: string): Promise<void> {
  const { auth } = init();
  await sendSignInLinkToEmail(auth, email, {
    url: `${location.origin}/settings`,
    handleCodeInApp: true,
  });
  localStorage.setItem(EMAIL_KEY, email);
}

async function completeEmailLink(): Promise<void> {
  const { auth } = init();
  const email = localStorage.getItem(EMAIL_KEY) ?? window.prompt("E-mail") ?? "";
  if (!email) return;
  await signInWithEmailLink(auth, email, location.href);
  localStorage.removeItem(EMAIL_KEY);
  history.replaceState(null, "", location.pathname);
}

/** Signs out; `keepLocal = false` also removes the contacts from this device. */
export async function signOutOfSync(keepLocal: boolean): Promise<void> {
  const { auth } = init();
  stopSync?.();
  stopSync = null;
  await signOut(auth);
  localStorage.removeItem(SYNC_FLAG);
  if (!keepLocal) {
    await db.transaction(
      "rw",
      [db.contacts, db.groups, db.avatars, db.interactions, db.meta],
      async () => {
        await Promise.all([
          db.contacts.clear(),
          db.groups.clear(),
          db.avatars.clear(),
          db.interactions.clear(),
          db.meta.clear(),
        ]);
      },
    );
  }
}

/** Pushes now (the service also pushes by itself a moment after every change). */
export async function syncNow(): Promise<void> {
  const uid = auth?.currentUser?.uid;
  if (uid) await push(uid);
}

async function run(uid: string): Promise<void> {
  const { firestore } = init();
  store.dispatch(syncStatusChanged("starting"));
  // another account was used on this device before: everything here goes to the new account too
  const owner = (await db.meta.get("syncUid"))?.value;
  if (owner !== uid) {
    await markAllDirty();
    await db.meta.put({ key: "syncUid", value: uid });
  }
  const unsubscribers: Unsubscribe[] = collections.map((name) => pull(firestore, uid, name));

  let timer: number | undefined;
  const dirty = liveQuery(async () =>
    (
      await Promise.all([
        db.contacts.where("dirty").equals(1).count(),
        db.groups.where("dirty").equals(1).count(),
        db.avatars.where("dirty").equals(1).count(),
        db.interactions.where("dirty").equals(1).count(),
      ])
    ).reduce((a, b) => a + b, 0),
  ).subscribe((count) => {
    window.clearTimeout(timer);
    if (count > 0) timer = window.setTimeout(() => void push(uid), 800);
  });
  const online = () => void push(uid);
  window.addEventListener("online", online);

  stopSync = () => {
    unsubscribers.forEach((u) => u());
    dirty.unsubscribe();
    window.clearTimeout(timer);
    window.removeEventListener("online", online);
  };
  void purgeRemoteTombstones(firestore, uid);
  await push(uid);
}

async function markAllDirty(): Promise<void> {
  await db.transaction("rw", [db.contacts, db.groups, db.avatars, db.interactions], async () => {
    await db.contacts.toCollection().modify({ dirty: 1 });
    await db.groups.toCollection().modify({ dirty: 1 });
    await db.avatars.toCollection().modify({ dirty: 1 });
    await db.interactions.toCollection().modify({ dirty: 1 });
  });
}

let pushing = false;

async function push(uid: string): Promise<void> {
  if (pushing || !navigator.onLine) return;
  const { firestore } = init();
  pushing = true;
  store.dispatch(syncStatusChanged("syncing"));
  try {
    const items: {
      name: CollectionName;
      id: string;
      updatedAt: number;
      data: Record<string, unknown>;
    }[] = [];
    for (const c of await db.contacts.where("dirty").equals(1).toArray())
      items.push({ name: "contacts", id: c.id, updatedAt: c.updatedAt, data: contactToRemote(c) });
    for (const g of await db.groups.where("dirty").equals(1).toArray())
      items.push({ name: "groups", id: g.id, updatedAt: g.updatedAt, data: groupToRemote(g) });
    for (const i of await db.interactions.where("dirty").equals(1).toArray())
      items.push({
        name: "interactions",
        id: i.id,
        updatedAt: i.updatedAt,
        data: interactionToRemote(i),
      });
    for (const a of await db.avatars.where("dirty").equals(1).toArray()) {
      const remote: RemoteAvatar = {
        id: a.id,
        type: a.blob.type || "image/webp",
        base64: await blobToBase64(a.blob),
        updatedAt: a.updatedAt,
      };
      items.push({ name: "avatars", id: a.id, updatedAt: a.updatedAt, data: { ...remote } });
    }
    for (let i = 0; i < items.length; i += BATCH) {
      const chunk = items.slice(i, i + BATCH);
      const batch = writeBatch(firestore);
      for (const item of chunk) {
        batch.set(doc(firestore, "users", uid, item.name, item.id), {
          ...stripUndefined(item.data),
          syncedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      // clear the flag only where nothing changed while the batch was on its way
      for (const item of chunk) {
        await db
          .table(item.name)
          .where("id")
          .equals(item.id)
          .modify((r: { updatedAt: number; dirty: number }) => {
            if (r.updatedAt === item.updatedAt) r.dirty = 0;
          });
      }
    }
    store.dispatch(syncStatusChanged("synced"));
  } catch {
    store.dispatch(syncStatusChanged("error"));
  } finally {
    pushing = false;
  }
}

function pull(firestore: Firestore, uid: string, name: CollectionName): Unsubscribe {
  const cursorKey = `syncCursor:${uid}:${name}`;
  let unsubscribe: Unsubscribe = () => undefined;
  let stopped = false;
  void db.meta.get(cursorKey).then((row) => {
    if (stopped) return;
    const since = typeof row?.value === "number" ? row.value : 0;
    const q = query(
      collection(firestore, "users", uid, name),
      where("syncedAt", ">", Timestamp.fromMillis(since)),
      orderBy("syncedAt"),
    );
    unsubscribe = onSnapshot(
      q,
      (snap) => {
        const docs = snap
          .docChanges()
          .flatMap((ch) =>
            ch.type !== "removed" && !ch.doc.metadata.hasPendingWrites ? [ch.doc] : [],
          );
        if (docs.length) void apply(name, docs, cursorKey);
      },
      () => store.dispatch(syncStatusChanged("error")),
    );
  });
  return () => {
    stopped = true;
    unsubscribe();
  };
}

async function apply(
  name: CollectionName,
  docs: QueryDocumentSnapshot[],
  cursorKey: string,
): Promise<void> {
  const region = store.getState().settings.region;
  let cursor = 0;
  const table = db.table(name);
  await db.transaction("rw", [table, db.meta], async () => {
    for (const d of docs) {
      const data = d.data();
      const syncedAt = (data.syncedAt as Timestamp | null)?.toMillis() ?? 0;
      cursor = Math.max(cursor, syncedAt);
      const remoteUpdated = typeof data.updatedAt === "number" ? data.updatedAt : 0;
      const local = (await table.get(d.id)) as { updatedAt: number; dirty: 0 | 1 } | undefined;
      if (resolve(local, { updatedAt: remoteUpdated }) === "local") continue;
      const record = fromRemote(name, d.id, data, region);
      if (record) await table.put(record);
    }
    const previous = (await db.meta.get(cursorKey))?.value;
    if (cursor > (typeof previous === "number" ? previous : 0))
      await db.meta.put({ key: cursorKey, value: cursor });
  });
  store.dispatch(syncStatusChanged("synced"));
}

/** A remote document as a Dexie record, validated again; a broken document is ignored. */
function fromRemote(
  name: CollectionName,
  id: string,
  data: Record<string, unknown>,
  region: string,
): object | null {
  const { syncedAt: _s, ...rest } = data;
  const base = { id, updatedAt: Number(rest.updatedAt) || 0, dirty: 0 as const };
  if (name === "avatars") {
    if (typeof rest.base64 !== "string" || typeof rest.type !== "string") return null;
    return { ...base, blob: base64ToBlob(rest.base64, rest.type) };
  }
  if (name === "interactions") return interactionFromRemote(id, rest);
  if (name === "groups") {
    if (typeof rest.name !== "string") return null;
    return { ...rest, ...base };
  }
  const fields = contactInputSchema.safeParse({ ...rest, favorite: rest.favorite === 1 });
  if (!fields.success) return null;
  const contact: Contact = {
    ...fields.data,
    ...deriveFields(fields.data, region),
    ...base,
    favorite: fields.data.favorite ? 1 : 0,
    createdAt: Number(rest.createdAt) || base.updatedAt,
    ...(typeof rest.deletedAt === "number" ? { deletedAt: rest.deletedAt } : {}),
  };
  return contact;
}

/** Tombstones older than the trash period are removed from the account too, so it does not grow forever. */
async function purgeRemoteTombstones(firestore: Firestore, uid: string): Promise<void> {
  const cutoff = Date.now() - TRASH_DAYS * DAY_MS;
  try {
    for (const name of ["contacts", "interactions"] as const) {
      const old = await getDocs(
        query(collection(firestore, "users", uid, name), where("deletedAt", "<", cutoff)),
      );
      await Promise.all(old.docs.map((d) => deleteDoc(d.ref)));
    }
  } catch {
    // a later start tries again
  }
}
