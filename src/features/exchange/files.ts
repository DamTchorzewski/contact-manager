import { createBackup, vcardSources, toFields } from "@/db/exchange";
import { liveContacts } from "@/db/contacts";
import { db } from "@/db/db";
import { writeCsv } from "@/domain/csv";
import { writeVCard, writeVCards, type VCardVersion } from "@/domain/vcard/write";
import { download, today } from "@/lib/download";

/** The kind of a picked file, by its extension first and its first bytes second. */
export function fileKind(name: string, text: string): "vcard" | "csv" | "backup" | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const head = text.trimStart().slice(0, 20).toUpperCase();
  if (ext === "vcf" || ext === "vcard" || head.startsWith("BEGIN:VCARD")) return "vcard";
  if (ext === "json" || head.startsWith("{")) return "backup";
  if (ext === "csv" || ext === "txt") return "csv";
  return null;
}

export async function exportVCard(version: VCardVersion): Promise<number> {
  const contacts = await liveContacts();
  const text = writeVCards(await vcardSources(contacts), version);
  download(`contacts-${today()}.vcf`, text, "text/vcard;charset=utf-8");
  return contacts.length;
}

export async function exportCsv(region: string): Promise<number> {
  const contacts = await liveContacts();
  const sources = await vcardSources(contacts);
  // a BOM so Excel reads the UTF-8 names correctly
  const rows = contacts.map((c, i) => ({ fields: toFields(c), groups: sources[i]?.groups ?? [] }));
  const text = "\uFEFF" + writeCsv(rows, region);
  download(`contacts-${today()}.csv`, text, "text/csv;charset=utf-8");
  return contacts.length;
}

export async function exportBackup(): Promise<number> {
  const backup = await createBackup();
  download(`contact-manager-backup-${today()}.json`, JSON.stringify(backup), "application/json");
  return backup.contacts.length;
}

/** One contact as a vCard 3.0 without its photo, small enough for a QR code. */
export async function contactVCard(id: string): Promise<string | null> {
  const c = await db.contacts.get(id);
  if (!c) return null;
  return writeVCard(
    { id: c.id, fields: { ...toFields(c), avatarId: undefined }, groups: [] },
    "3.0",
  );
}
