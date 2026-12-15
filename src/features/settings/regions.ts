/** The countries offered as the default phone region; the list is short on purpose, any ISO code works in data. */
export const regions = [
  "PL",
  "DE",
  "GB",
  "IE",
  "US",
  "CA",
  "FR",
  "ES",
  "IT",
  "NL",
  "BE",
  "CZ",
  "SK",
  "UA",
  "LT",
  "SE",
  "NO",
  "DK",
  "AT",
  "CH",
] as const;

/** The country's name in the UI language, from the browser's own data. */
export function regionName(code: string, language: string): string {
  try {
    return new Intl.DisplayNames([language], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
