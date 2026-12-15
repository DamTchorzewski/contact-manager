/* eslint-disable @typescript-eslint/no-unsafe-class-instance-assignment -- the test contexts hand out the compat
   Firestore, which the modular functions accept, as the rules-unit-testing docs show */
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

// Runs against the Firestore emulator: `pnpm test:rules` (needs Java 21).
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-contact-manager",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8085 },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
});
afterAll(async () => {
  await env.cleanup();
});

const contact = (id: string) => ({
  id,
  firstName: "Ada",
  updatedAt: 1,
  syncedAt: serverTimestamp(),
});

describe("Firestore rules", () => {
  it("lets a user write and read their own contacts", async () => {
    const db = env.authenticatedContext("ada").firestore();
    await assertSucceeds(setDoc(doc(db, "users/ada/contacts/c1"), contact("c1")));
    await assertSucceeds(getDoc(doc(db, "users/ada/contacts/c1")));
  });

  it("denies another user and a signed-out visitor", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/ada/contacts/c1"), { id: "c1", updatedAt: 1 });
    });
    const bob = env.authenticatedContext("bob").firestore();
    await assertFails(getDoc(doc(bob, "users/ada/contacts/c1")));
    await assertFails(setDoc(doc(bob, "users/ada/contacts/c2"), contact("c2")));
    const anon = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, "users/ada/contacts/c1")));
  });

  it("refuses a document without the server time, with another id, or outside the three collections", async () => {
    const db = env.authenticatedContext("ada").firestore();
    await assertFails(
      setDoc(doc(db, "users/ada/contacts/c1"), { id: "c1", updatedAt: 1, syncedAt: 5 }),
    );
    await assertFails(setDoc(doc(db, "users/ada/contacts/c1"), contact("other")));
    await assertFails(setDoc(doc(db, "users/ada/notes/n1"), contact("n1")));
  });

  it("caps the size of a photo", async () => {
    const db = env.authenticatedContext("ada").firestore();
    const avatar = (size: number) => ({
      id: "a1",
      type: "image/webp",
      base64: "A".repeat(size),
      updatedAt: 1,
      syncedAt: serverTimestamp(),
    });
    await assertSucceeds(setDoc(doc(db, "users/ada/avatars/a1"), avatar(1000)));
    await assertFails(setDoc(doc(db, "users/ada/avatars/a1"), avatar(200_001)));
  });

  it("accepts a valid interaction of the owner and refuses a broken one or another user", async () => {
    const db = env.authenticatedContext("ada").firestore();
    const entry = (extra: Record<string, unknown> = {}) => ({
      id: "i1",
      contactId: "c1",
      on: "2026-12-12",
      kind: "meeting",
      title: "Coffee",
      note: "Talked about offline-first apps",
      createdAt: 1,
      updatedAt: 1,
      syncedAt: serverTimestamp(),
      ...extra,
    });
    await assertSucceeds(setDoc(doc(db, "users/ada/interactions/i1"), entry()));
    await assertSucceeds(getDoc(doc(db, "users/ada/interactions/i1")));
    await assertFails(setDoc(doc(db, "users/ada/interactions/i1"), entry({ kind: "spam" })));
    await assertFails(setDoc(doc(db, "users/ada/interactions/i1"), entry({ on: "12.12.2026" })));
    await assertFails(
      setDoc(doc(db, "users/ada/interactions/i1"), entry({ note: "x".repeat(2001) })),
    );
    const bob = env.authenticatedContext("bob").firestore();
    await assertFails(getDoc(doc(bob, "users/ada/interactions/i1")));
    await assertFails(setDoc(doc(bob, "users/ada/interactions/i2"), entry({ id: "i2" })));
  });
});
