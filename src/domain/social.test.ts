import { describe, expect, it } from "vitest";
import { socialLink } from "./social";

describe("socialLink", () => {
  it("names known services and keeps the handle", () => {
    expect(socialLink("https://www.linkedin.com/in/ada-lovelace/")).toEqual({
      href: "https://www.linkedin.com/in/ada-lovelace/",
      service: "LinkedIn",
      handle: "ada-lovelace",
    });
    expect(socialLink("github.com/ada")).toMatchObject({ service: "GitHub", handle: "ada" });
    expect(socialLink("x.com/ada")).toMatchObject({ service: "X" });
  });

  it("falls back to the host and refuses non-web links", () => {
    expect(socialLink("https://mastodon.social/@ada")).toMatchObject({
      service: "mastodon.social",
      handle: "@ada",
    });
    expect(socialLink("javascript:alert(1)").href).toBeNull();
  });
});
