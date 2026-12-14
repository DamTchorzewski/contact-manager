import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";

/** E.164 normalisation and display of phone numbers (ADR 0005). */

/** `+48600100200` for a number libphonenumber-js can read in the default region, otherwise undefined. */
export function toE164(raw: string, region: string): string | undefined {
  const parsed = parsePhoneNumberFromString(raw, region as CountryCode);
  if (!parsed?.isPossible()) return undefined;
  return parsed.number;
}

/**
 * How a number is shown: the national format for numbers of the default region, the international one for the rest,
 * and the raw text when it cannot be parsed.
 */
export function formatPhone(
  phone: { raw: string; e164?: string | undefined },
  region: string,
): string {
  if (!phone.e164) return phone.raw;
  const parsed = parsePhoneNumberFromString(phone.e164);
  if (!parsed) return phone.raw;
  return parsed.country === region ? parsed.formatNational() : parsed.formatInternational();
}

/** The digits of a search query, for matching numbers typed with any spacing. */
export function digitsOf(text: string): string {
  return text.replace(/\D/g, "");
}

/** `tel:` link target: E.164 when known, else the typed digits and a leading plus. */
export function telHref(phone: { raw: string; e164?: string | undefined }): string {
  return `tel:${phone.e164 ?? phone.raw.replace(/[^\d+]/g, "")}`;
}
