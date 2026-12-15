import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { addInteraction, updateInteraction } from "@/db/interactions";
import { interactionKinds, type Interaction, type InteractionKind } from "@/domain/interaction";
import { today } from "./useInteractions";

const field =
  "mt-1 block w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink placeholder:text-muted";

/**
 * Adds or edits one entry of the timeline in a native modal dialog (focus is trapped and given back by the
 * browser). `editing` is the entry, "new" for a new one, or null when closed.
 */
export function InteractionDialog({
  contactId,
  editing,
  onClose,
}: {
  contactId: string;
  editing: Interaction | "new" | null;
  onClose: (saved: boolean) => void;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [error, setError] = useState(false);
  const item = editing === "new" ? null : editing;

  useEffect(() => {
    if (editing) {
      if (!dialog.current?.open) dialog.current?.showModal();
    } else dialog.current?.close();
  }, [editing]);

  const close = (saved: boolean) => {
    setError(false);
    onClose(saved);
  };

  async function submit(e: { preventDefault: () => void; currentTarget: HTMLFormElement }) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => {
      const value = data.get(key);
      return typeof value === "string" ? value : "";
    };
    const input = {
      contactId,
      on: text("on"),
      kind: text("kind") as InteractionKind,
      title: text("title"),
      note: text("note"),
    };
    try {
      if (item) await updateInteraction(item.id, input);
      else await addInteraction(input);
      close(true);
    } catch {
      setError(true);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onClose={() => {
        if (editing) close(false);
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card p-6 text-ink shadow-2xl backdrop:bg-black/60"
    >
      {editing ? (
        <form onSubmit={(e) => void submit(e)} key={item?.id ?? "new"}>
          <h2 id={`${id}-title`} className="mb-4 text-xl font-semibold">
            {item ? t("timeline.editTitle") : t("timeline.addTitle")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              {t("timeline.date")}
              <input
                name="on"
                type="date"
                required
                max="2100-12-31"
                defaultValue={item?.on ?? today()}
                className={field}
              />
            </label>
            <label className="text-sm font-medium">
              {t("timeline.kind")}
              <select name="kind" defaultValue={item?.kind ?? "meeting"} className={field}>
                {interactionKinds.map((k) => (
                  <option key={k} value={k}>
                    {t(`timeline.kinds.${k}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium sm:col-span-2">
              {t("timeline.titleField")}
              <input
                name="title"
                maxLength={120}
                defaultValue={item?.title ?? ""}
                placeholder={t("timeline.titlePlaceholder")}
                className={field}
              />
            </label>
            <label className="text-sm font-medium sm:col-span-2">
              {t("timeline.note")}
              <textarea
                name="note"
                rows={4}
                maxLength={2000}
                defaultValue={item?.note ?? ""}
                className={field}
              />
            </label>
          </div>
          {error ? (
            <p role="alert" className="mt-3 text-sm text-danger">
              {t("timeline.error")}
            </p>
          ) : null}
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={() => close(false)}>{t("editor.cancel")}</Button>
            <Button type="submit" variant="primary">
              {t("editor.save")}
            </Button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
