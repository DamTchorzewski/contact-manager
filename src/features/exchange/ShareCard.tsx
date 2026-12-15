import { Download, QrCode as QrIcon, Share2 } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { download } from "@/lib/download";
import { contactVCard } from "./files";
import { QrButton } from "./QrButton";

const QrCode = lazy(async () => ({ default: (await import("./QrCode")).QrCode }));

const fileName = (name: string) =>
  `${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "contact"}.vcf`;

/**
 * The contact as a vCard QR code (scan it to save the contact on a phone), shared through the system share sheet
 * where the browser has one, or downloaded as a `.vcf` file. Nothing goes through a server.
 */
export function ShareCard({
  id,
  name,
  updatedAt,
}: {
  id: string;
  name: string;
  updatedAt: number;
}) {
  const { t } = useTranslation();
  const [vcard, setVcard] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void contactVCard(id).then((v) => {
      if (live) setVcard(v);
    });
    return () => {
      live = false;
    };
  }, [id, updatedAt]);

  const file = vcard ? new File([vcard], fileName(name), { type: "text/vcard" }) : null;
  const canShare =
    !!file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  return (
    <Card id="share" title={t("qr.cardTitle")} icon={<QrIcon />}>
      <div className="flex flex-wrap items-center gap-5">
        <div className="size-36 shrink-0 overflow-hidden rounded-xl bg-white p-1">
          {vcard ? (
            <Suspense fallback={null}>
              <QrCode text={vcard} label={t("qr.label", { name })} size={136} />
            </Suspense>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t("qr.scan")}</p>
          <p className="text-sm text-muted">vCard 3.0</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {canShare ? (
              <Button
                onClick={() => {
                  void navigator.share({ files: [file], title: name }).catch(() => undefined);
                }}
              >
                <Share2 aria-hidden="true" className="size-4" />
                {t("qr.share")}
              </Button>
            ) : null}
            <QrButton id={id} name={name} />
            <Button
              disabled={!vcard}
              onClick={() => {
                if (vcard) download(fileName(name), vcard, "text/vcard");
              }}
            >
              <Download aria-hidden="true" className="size-4" />
              {t("qr.download")}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
