import { describe, expect, it } from "vitest";
import type { Contact } from "@/domain/contact";
import { firebaseConfig } from "./config";
import { contactToRemote, resolve } from "./records";

describe("sync records", () => {
  it("lets the later edit win and keeps an unpushed newer local edit", () => {
    expect(resolve(undefined, { updatedAt: 5 })).toBe("remote");
    expect(resolve({ updatedAt: 10, dirty: 1 }, { updatedAt: 5 })).toBe("local");
    expect(resolve({ updatedAt: 4, dirty: 1 }, { updatedAt: 5 })).toBe("remote");
    expect(resolve({ updatedAt: 5, dirty: 0 }, { updatedAt: 5 })).toBe("local");
    expect(resolve({ updatedAt: 3, dirty: 0 }, { updatedAt: 5 })).toBe("remote");
  });

  it("sends the user's fields, not the local index fields", () => {
    const c = {
      id: "1",
      firstName: "Ada",
      lastName: "",
      phones: [],
      emails: [],
      addresses: [],
      socials: [],
      groupIds: [],
      favorite: 1,
      createdAt: 1,
      updatedAt: 2,
      dirty: 1,
      phonesE164: [],
      emailsLower: [],
      sortKey: "ada",
      nickname: undefined,
    } as unknown as Contact;
    const remote = contactToRemote(c);
    expect(remote).not.toHaveProperty("dirty");
    expect(remote).not.toHaveProperty("sortKey");
    expect(remote).not.toHaveProperty("nickname");
    expect(remote).toMatchObject({ id: "1", firstName: "Ada", favorite: 1, updatedAt: 2 });
  });

  it("turns sync off when the web config is incomplete", () => {
    expect(firebaseConfig({ VITE_FIREBASE_API_KEY: "k" })).toBeNull();
    expect(
      firebaseConfig({
        VITE_FIREBASE_API_KEY: "k",
        VITE_FIREBASE_APP_ID: "a",
        VITE_FIREBASE_PROJECT_ID: "p",
        VITE_FIREBASE_AUTH_DOMAIN: "",
      })?.authDomain,
    ).toBe(location.host);
  });
  it("validates a remote interaction and drops a broken one", async () => {
    const { interactionFromRemote } = await import("./records");
    expect(
      interactionFromRemote("i1", {
        contactId: "c1",
        on: "2026-12-12",
        kind: "call",
        updatedAt: 5,
      }),
    ).toMatchObject({ id: "i1", createdAt: 5, dirty: 0, title: "" });
    expect(interactionFromRemote("i1", { contactId: "c1", on: "bad", kind: "call" })).toBeNull();
  });
});
