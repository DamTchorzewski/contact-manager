import { describe, expect, it } from "vitest";
import { onlineChanged, signedIn, signedOut, syncSlice, syncStatusChanged } from "./syncSlice";

const reduce = syncSlice.reducer;

describe("syncSlice", () => {
  it("follows sign-in, sync and sign-out", () => {
    let s = reduce(undefined, signedIn("ada@example.com"));
    s = reduce(s, syncStatusChanged("synced"));
    expect(s).toMatchObject({ email: "ada@example.com", status: "synced" });
    expect(s.lastSyncedAt).toBeTypeOf("number");
    s = reduce(reduce(s, onlineChanged(false)), signedOut());
    expect(s).toMatchObject({ email: null, status: "off", online: false });
  });
});
