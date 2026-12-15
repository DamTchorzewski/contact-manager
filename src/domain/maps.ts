import type { Address } from "./contact";

/** One line for a map search: "ul. Prosta 12, 00-850 Warszawa, Polska". */
export function addressLine(a: Address): string {
  return [a.street, [a.postalCode, a.city].filter(Boolean).join(" "), a.region, a.country]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
}

export function googleMapsUrl(a: Address): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine(a))}`;
}

export function openStreetMapUrl(a: Address): string {
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(addressLine(a))}`;
}
