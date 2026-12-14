import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { mergeFields } from "@/domain/duplicates";
import { createContact, liveContacts } from "./contacts";
import { createDb } from "./db";
import { toFields } from "./exchange";
import { mergeContacts, undoMerge } from "./merge";

const database = createDb("merge-test");
beforeEach(async () => {
  await database.contacts.clear();
});
afterAll(() => {
  database.close();
});

describe("merge", () => {
  it("merges two contacts into the first and undoes it", async () => {
    const a = await createContact(
      { firstName: "Anna", phones: [{ raw: "600100200", type: "mobile" }] },
      "PL",
      database,
    );
    const b = await createContact(
      { firstName: "Anna", emails: [{ address: "a@example.com", type: "home" }] },
      "PL",
      database,
    );
    const fields = mergeFields([toFields(a), toFields(b)], {}, (f) => f);
    const undo = await mergeContacts(a.id, [b.id], fields, "PL", database);

    const [only] = await liveContacts(database);
    expect(only?.id).toBe(a.id);
    expect(only?.emailsLower).toEqual(["a@example.com"]);
    expect(only?.phonesE164).toEqual(["+48600100200"]);

    await undoMerge(undo, database);
    const back = await liveContacts(database);
    expect(back).toHaveLength(2);
    expect(back.find((c) => c.id === a.id)?.emails).toEqual([]);
  });
});
