import { describe, expect, it } from "vitest";
import {
  addDays,
  cadenceStatus,
  companiesOf,
  daysBetween,
  lastInteractionByContact,
  relationshipInsights,
  sortTimeline,
} from "./interaction";
import { interactionInputSchema } from "./schema";

const created = Date.UTC(2026, 0, 1, 12);

describe("dates", () => {
  it("counts days across a month and a leap day", () => {
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});

describe("cadenceStatus", () => {
  it("is null without a cadence", () => {
    expect(cadenceStatus({ createdAt: created }, undefined, "2026-02-01")).toBeNull();
  });

  it("counts from the last interaction", () => {
    const s = cadenceStatus({ cadenceDays: 60, createdAt: created }, "2026-11-12", "2026-12-27");
    expect(s).toMatchObject({ due: "2027-01-11", daysLeft: 15, state: "soon" });
    expect(s?.remaining).toBeCloseTo(0.25);
  });

  it("falls back to the day they met, then the day added", () => {
    const met = cadenceStatus(
      { cadenceDays: 30, metOn: "2026-06-01", createdAt: created },
      undefined,
      "2026-06-11",
    );
    expect(met).toMatchObject({ since: "2026-06-01", daysLeft: 20, state: "ok" });
    const added = cadenceStatus({ cadenceDays: 7, createdAt: created }, undefined, "2026-01-20");
    expect(added).toMatchObject({ since: "2026-01-01", state: "overdue", remaining: 0 });
  });
});

describe("timeline", () => {
  it("sorts newest first and keeps the last day per contact, tombstones ignored", () => {
    const items = [
      { contactId: "a", on: "2026-01-02", createdAt: 1 },
      { contactId: "a", on: "2026-03-02", createdAt: 2 },
      { contactId: "b", on: "2026-05-01", createdAt: 3, deletedAt: 9 },
    ];
    expect(sortTimeline(items).map((i) => i.on)).toEqual([
      "2026-05-01",
      "2026-03-02",
      "2026-01-02",
    ]);
    expect([...lastInteractionByContact(items)]).toEqual([["a", "2026-03-02"]]);
  });

  it("validates an entry", () => {
    expect(
      interactionInputSchema.safeParse({ contactId: "a", on: "2026-02-30", kind: "call" }).success,
    ).toBe(false);
    expect(
      interactionInputSchema.parse({ contactId: "a", on: "2026-02-03", kind: "call" }),
    ).toMatchObject({ title: "", note: "" });
  });
});

describe("relationshipInsights", () => {
  it("reports the first meeting, the count and the average gap", () => {
    const i = relationshipInsights(
      { createdAt: created, metOn: "2026-08-22" },
      [{ on: "2026-08-22" }, { on: "2026-10-14" }, { on: "2026-12-12" }],
      "2026-12-14",
    );
    expect(i).toEqual({
      firstMet: "2026-08-22",
      daysKnown: 114,
      total: 3,
      averageGap: 56,
      lastOn: "2026-12-12",
    });
  });

  it("works with no interactions", () => {
    expect(relationshipInsights({ createdAt: created }, [], "2026-01-11")).toMatchObject({
      firstMet: "2026-01-01",
      total: 0,
      averageGap: null,
    });
  });
});

describe("companiesOf", () => {
  it("groups by company ignoring case and spacing", () => {
    const list = companiesOf([
      { company: "Acme  Labs" },
      { company: "acme labs" },
      { company: "Zeta" },
      {},
    ]);
    expect(list.map((c) => [c.name, c.contacts.length])).toEqual([
      ["Acme Labs", 2],
      ["Zeta", 1],
    ]);
  });
});
