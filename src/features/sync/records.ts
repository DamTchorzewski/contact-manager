import type { Contact } from "@/domain/contact";
import type { Group } from "@/db/db";
import type { Interaction } from "@/domain/interaction";
import { interactionInputSchema } from "@/domain/schema";

/** The synced collections under `users/{uid}/`. */
export const collections = ["contacts", "groups", "avatars", "interactions"] as const;
export type CollectionName = (typeof collections)[number];

/** What every synced record has: an id, the client time of the last edit and a tombstone. */
export interface Versioned {
  id: string;
  updatedAt: number;
  deletedAt?: number | undefined;
  dirty: 0 | 1;
}

/** An avatar as stored in Firestore: the photo as base64 (a few kB of WebP). */
export interface RemoteAvatar {
  id: string;
  type: string;
  base64: string;
  updatedAt: number;
}

/** Local-only fields are not sent: `dirty` and the index fields Dexie derives again. */
export function contactToRemote(c: Contact): Record<string, unknown> {
  const { dirty: _d, phonesE164: _p, emailsLower: _e, birthdayKey: _b, sortKey: _s, ...rest } = c;
  return stripUndefined(rest);
}

export function groupToRemote(g: Group): Record<string, unknown> {
  const { dirty: _d, ...rest } = g;
  return stripUndefined(rest);
}

export function interactionToRemote(i: Interaction): Record<string, unknown> {
  const { dirty: _d, ...rest } = i;
  return stripUndefined(rest);
}

/** A remote interaction as a Dexie record, validated again; null when it is broken. */
export function interactionFromRemote(
  id: string,
  data: Record<string, unknown>,
): Interaction | null {
  const fields = interactionInputSchema.safeParse(data);
  if (!fields.success) return null;
  const updatedAt = Number(data.updatedAt) || 0;
  return {
    ...fields.data,
    id,
    createdAt: Number(data.createdAt) || updatedAt,
    updatedAt,
    ...(typeof data.deletedAt === "number" ? { deletedAt: data.deletedAt } : {}),
    dirty: 0,
  };
}

/** Firestore refuses `undefined`; optional fields are simply left out. */
export function stripUndefined<T extends object>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Last writer wins per record: a remote version replaces the local one unless the local one has an edit that is not
 * pushed yet and is newer. Returns "remote" to write the remote version into Dexie, "local" to keep (and push) ours.
 */
export function resolve(
  local: Pick<Versioned, "updatedAt" | "dirty"> | undefined,
  remote: Pick<Versioned, "updatedAt">,
): "remote" | "local" {
  if (!local) return "remote";
  if (local.dirty === 1 && local.updatedAt >= remote.updatedAt) return "local";
  if (local.dirty === 0 && local.updatedAt === remote.updatedAt) return "local";
  return "remote";
}
