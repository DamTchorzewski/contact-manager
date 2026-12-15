import { ScanText } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { buttonClass } from "@/components/buttonClass";
import type { CardFields } from "@/domain/businessCard";

type State =
  { kind: "idle" } | { kind: "reading"; progress: number } | { kind: "done" | "empty" | "error" };

/**
 * "Scan a business card": a photo is read on this device (Tesseract.js, loaded on the first scan) and the fields it
 * finds fill the empty parts of the form, for the user to check before saving.
 */
export function ScanCard({ onFields }: { onFields: (fields: CardFields) => void }) {
  const { t } = useTranslation();
  const id = useId();
  const [state, setState] = useState<State>({ kind: "idle" });

  async function read(file: File) {
    setState({ kind: "reading", progress: 0 });
    try {
      const { scanBusinessCard } = await import("@/features/ocr/scan");
      const { fields } = await scanBusinessCard(file, (progress) =>
        setState({ kind: "reading", progress }),
      );
      const found =
        fields.phones.length + fields.emails.length + (fields.firstName || fields.company ? 1 : 0);
      if (found) onFields(fields);
      setState({ kind: found ? "done" : "empty" });
    } catch {
      setState({ kind: "error" });
    }
  }

  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-3xl border border-dashed border-line bg-card/60 p-4">
      <input
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        className="peer sr-only"
        disabled={state.kind === "reading"}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void read(file);
        }}
      />
      <label
        htmlFor={id}
        className={buttonClass(
          "secondary",
          "cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-focus",
        )}
      >
        <ScanText aria-hidden="true" className="size-4" />
        {t("scan.button")}
      </label>
      <p aria-live="polite" className="min-w-0 flex-1 text-sm text-muted">
        {state.kind === "reading"
          ? t("scan.reading", { percent: Math.round(state.progress * 100) })
          : state.kind === "idle"
            ? t("scan.hint")
            : t(`scan.${state.kind}`)}
      </p>
    </div>
  );
}
