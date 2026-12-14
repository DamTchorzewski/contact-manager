import { describe, expect, it } from "vitest";
import { addressLine, googleMapsUrl, openStreetMapUrl } from "./maps";

const a = {
  street: "ul. Prosta 12",
  city: "Warszawa",
  postalCode: "00-850",
  region: "",
  country: "Polska",
  type: "home" as const,
};

describe("map links", () => {
  it("joins the filled parts of an address", () => {
    expect(addressLine(a)).toBe("ul. Prosta 12, 00-850 Warszawa, Polska");
  });

  it("encodes the address into Google Maps and OpenStreetMap searches", () => {
    expect(googleMapsUrl(a)).toBe(
      "https://www.google.com/maps/search/?api=1&query=ul.%20Prosta%2012%2C%2000-850%20Warszawa%2C%20Polska",
    );
    expect(openStreetMapUrl(a)).toContain("openstreetmap.org/search?query=ul.%20Prosta");
  });
});
