/** One content line of a vCard: `item1.TEL;TYPE=CELL,VOICE;PREF=1:+48 600 100 200`. */
export interface VProperty {
  /** `item1` of `item1.TEL` (Apple groups a value with its `X-ABLabel`). */
  group?: string;
  /** Upper case: `TEL`. */
  name: string;
  /** Upper-case keys; `TYPE` values lower case and split on commas; a bare 2.1 parameter (`;CELL`) goes to TYPE. */
  params: Record<string, string[]>;
  /** The value, decoded from QUOTED-PRINTABLE, not yet unescaped (structured values split on `;` first). */
  value: string;
  /** The unfolded line, to keep unknown properties as they were. */
  raw: string;
}

/** Joins folded lines (a line break followed by a space or a tab), and 2.1 quoted-printable soft breaks. */
export function unfold(text: string): string[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  for (const line of lines) {
    const last = out.length - 1;
    const previous = out[last];
    if ((line.startsWith(" ") || line.startsWith("\t")) && previous !== undefined) {
      out[last] = previous + line.slice(1);
    } else if (
      previous !== undefined &&
      /QUOTED-PRINTABLE/i.test(previous.split(":")[0] ?? "") &&
      previous.endsWith("=")
    ) {
      out[last] = previous.slice(0, -1) + line;
    } else {
      out.push(line);
    }
  }
  return out.filter((l) => l.trim() !== "");
}

/** Splits on a separator that is not escaped with a backslash. */
export function splitEscaped(value: string, sep: string): string[] {
  const parts: string[] = [];
  let current = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i] ?? "";
    if (ch === "\\" && i + 1 < value.length) {
      current += ch + (value[i + 1] ?? "");
      i++;
    } else if (ch === sep) {
      parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

/** `\n` → line break, `\,` → `,`, `\;` → `;`, `\\` → `\`. */
export function unescapeText(value: string): string {
  return value.replace(/\\([nN,;:\\])/g, (_, ch: string) => (ch === "n" || ch === "N" ? "\n" : ch));
}

export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function decodeQuotedPrintable(value: string, charset: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const hex = value.slice(i + 1, i + 3);
    if (value[i] === "=" && /^[0-9A-F]{2}$/i.test(hex)) {
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else {
      bytes.push(value.charCodeAt(i) & 0xff);
    }
  }
  try {
    return new TextDecoder(charset).decode(new Uint8Array(bytes));
  } catch {
    return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
  }
}

/** Finds the `:` that ends the name and parameters (a quoted parameter value may hold a colon). */
function valueStart(line: string): number {
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted;
    else if (line[i] === ":" && !quoted) return i;
  }
  return -1;
}

export function parseLine(raw: string): VProperty | null {
  const colon = valueStart(raw);
  if (colon < 0) return null;
  const [head = "", ...paramParts] = splitEscaped(raw.slice(0, colon), ";");
  const dot = head.indexOf(".");
  const group = dot >= 0 ? head.slice(0, dot) : undefined;
  const name = (dot >= 0 ? head.slice(dot + 1) : head).trim().toUpperCase();
  const params: Partial<Record<string, string[]>> = {};
  for (const part of paramParts) {
    const eq = part.indexOf("=");
    const key = eq >= 0 ? part.slice(0, eq).trim().toUpperCase() : "TYPE";
    const rawValue = eq >= 0 ? part.slice(eq + 1) : part;
    const values = rawValue
      .split(",")
      .map((v) => v.trim().replace(/^"|"$/g, ""))
      .filter(Boolean)
      .map((v) => (key === "TYPE" ? v.toLowerCase() : v));
    // 2.1 writes `;QUOTED-PRINTABLE` and `;BASE64` bare
    if (eq < 0 && /^(quoted-printable|base64|b)$/i.test(rawValue.trim())) {
      (params.ENCODING ??= []).push(rawValue.trim().toUpperCase());
      continue;
    }
    (params[key] ??= []).push(...values);
  }
  let value = raw.slice(colon + 1);
  const encoding = params.ENCODING?.[0]?.toUpperCase();
  if (encoding === "QUOTED-PRINTABLE") {
    value = decodeQuotedPrintable(value, params.CHARSET?.[0] ?? "utf-8");
  }
  return {
    ...(group ? { group } : {}),
    name,
    params: params as Record<string, string[]>,
    value,
    raw,
  };
}

/** Splits a file into cards, each a list of properties (BEGIN, END and VERSION left out). */
export function tokenize(text: string): { version: string; props: VProperty[] }[] {
  const cards: { version: string; props: VProperty[] }[] = [];
  let current: { version: string; props: VProperty[] } | null = null;
  for (const line of unfold(text.replace(/^\uFEFF/, ""))) {
    const prop = parseLine(line);
    if (!prop) continue;
    if (prop.name === "BEGIN" && prop.value.trim().toUpperCase() === "VCARD") {
      current = { version: "3.0", props: [] };
    } else if (prop.name === "END" && prop.value.trim().toUpperCase() === "VCARD") {
      if (current) cards.push(current);
      current = null;
    } else if (current) {
      if (prop.name === "VERSION") current.version = prop.value.trim();
      else current.props.push(prop);
    }
  }
  return cards;
}
