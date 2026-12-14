import { describe, expect, it } from "vitest";
import { placement } from "./crop";

describe("avatar crop placement", () => {
  it("fills the square with the shorter side and centres the image", () => {
    const p = placement(400, 200, { zoom: 1, x: 0, y: 0 }, 100);
    expect(p).toMatchObject({ dw: 200, dh: 100, dx: -50, dy: 0 });
  });

  it("holds the shift so no empty edge shows", () => {
    const p = placement(400, 200, { zoom: 1, x: 999, y: 30 }, 100);
    expect(p).toMatchObject({ x: 50, y: 0, dx: 0 });
  });

  it("zooms around the centre", () => {
    const p = placement(100, 100, { zoom: 2, x: 0, y: 0 }, 100);
    expect(p).toMatchObject({ dw: 200, dx: -50, dy: -50 });
  });
});
