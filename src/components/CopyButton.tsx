import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppDispatch } from "@/store/hooks";
import { toastShown } from "@/store/uiSlice";

/** Copies a value to the clipboard and says so in the toast. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  return (
    <button
      type="button"
      aria-label={t("detail.copy", { what: label })}
      title={t("detail.copy", { what: label })}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(
          () => dispatch(toastShown({ message: "detail.copied" })),
          () => dispatch(toastShown({ message: "detail.copyFailed" })),
        );
      }}
      className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"
    >
      <Copy aria-hidden="true" className="size-4" />
    </button>
  );
}
