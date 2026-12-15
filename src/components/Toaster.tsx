import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { restoreContacts } from "@/db/contacts";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toastDismissed } from "@/store/uiSlice";

const VISIBLE_MS = 8000;

/** The one toast of the app; "Undo" restores the contacts a delete removed. */
export function Toaster() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const toast = useAppSelector((s) => s.ui.toast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => dispatch(toastDismissed(toast.id)), VISIBLE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [toast, dispatch]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-40 z-50 md:bottom-6"
    >
      {toast ? (
        <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-3 rounded-xl border border-line bg-ink p-3 text-paper shadow-lg">
          <p className="flex-1 text-sm">{t(toast.message, toast.values ?? {})}</p>
          {toast.undoDelete || toast.undoMerge || toast.undoInteraction ? (
            <button
              type="button"
              className="rounded-lg px-3 py-1.5 text-sm font-semibold underline underline-offset-2"
              onClick={() => {
                dispatch(toastDismissed(toast.id));
                // merge and the interaction log are not part of the first screen: their code loads on demand
                const { undoMerge, undoInteraction, undoDelete } = toast;
                if (undoMerge) void import("@/db/merge").then((m) => m.undoMerge(undoMerge));
                else if (undoInteraction)
                  void import("@/db/interactions").then((m) =>
                    m.restoreInteraction(undoInteraction),
                  );
                else void restoreContacts(undoDelete ?? []);
              }}
            >
              {t("app.undo")}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
