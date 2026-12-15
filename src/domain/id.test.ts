import { describe, expect, it } from "vitest";
import { uuidv7 } from "./id";

describe("uuidv7", () => {
  it("has the v7 layout and the time in the first 48 bits", () => {
    const id = uuidv7(0x0190_1234_5678, new Uint8Array(10));
    expect(id).toBe("01901234-5678-7000-8000-000000000000");
  });

  it("sorts by creation time", () => {
    expect(uuidv7(1000) < uuidv7(2000)).toBe(true);
  });
});
