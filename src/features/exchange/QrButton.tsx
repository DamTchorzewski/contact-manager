import { QrCode as QrIcon } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { contactVCard } from "./files";

const QrCode = lazy(async () => ({ default: (await import("./QrCode")).QrCode }));

/** Shows the contact as a vCard QR code, to scan into a phone's address book. */
export function QrButton({ id, name }: { id: string; name: string }) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [vcard, setVcard] = useState<string | null>(null);

  useEffect(() => {
    if (vcard) dialog.current?.showModal();
  }, [vcard]);

  return (
    <>
      <Button onClick={() => void contactVCard(id).then(setVcard)}>
        <QrIcon aria-hidden="true" className="size-4" />
        {t("qr.enlarge")}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="qr-title"
        onClose={() => setVcard(null)}
        className="m-auto rounded-2xl border border-line bg-card p-6 text-ink shadow-xl backdrop:bg-black/50"
      >
        <h2 id="qr-title" className="mb-1 text-xl font-semibold">
          {t("qr.title", { name })}
        </h2>
        <p className="mb-4 max-w-xs text-sm text-muted">{t("qr.hint")}</p>
        {vcard ? (
          <Suspense fallback={<div className="size-60" />}>
            <QrCode text={vcard} label={t("qr.label", { name })} />
          </Suspense>
        ) : null}
        <form method="dialog" className="mt-4 flex justify-end">
          <Button type="submit" variant="primary">
            {t("qr.close")}
          </Button>
        </form>
      </dialog>
    </>
  );
}
