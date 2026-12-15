import { deleteContacts } from "@/db/contacts";
import type { AppDispatch } from "@/store";
import { toastShown } from "@/store/uiSlice";

/** Deletes and offers an undo in the toast (the tombstone makes it reversible, ADR 0002). */
export async function deleteWithUndo(dispatch: AppDispatch, ids: string[]): Promise<void> {
  await deleteContacts(ids);
  dispatch(
    toastShown({ message: "contacts.deleted", values: { count: ids.length }, undoDelete: ids }),
  );
}
