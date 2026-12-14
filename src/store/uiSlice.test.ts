import { describe, expect, it } from "vitest";
import { toastDismissed, toastShown, uiSlice } from "./uiSlice";

const reduce = uiSlice.reducer;

describe("uiSlice", () => {
  it("shows a toast with a fresh id and dismisses only that one", () => {
    const shown = reduce(undefined, toastShown({ message: "contacts.deleted", undoDelete: ["a"] }));
    const id = shown.toast?.id ?? 0;
    expect(shown.toast).toMatchObject({ message: "contacts.deleted", undoDelete: ["a"] });
    expect(reduce(shown, toastDismissed(id + 1)).toast).not.toBeNull();
    expect(reduce(shown, toastDismissed(id)).toast).toBeNull();
  });
});
