import { Cloud, LogOut, RefreshCw } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { useAppSelector } from "@/store/hooks";
import { syncConfigured } from "./config";

const service = () => import("./service");

/** Settings → Sync between devices: optional sign-in with Google or an e-mail link. */
export function SyncPanel() {
  const { t } = useTranslation();
  const { status, email } = useAppSelector((s) => s.sync);
  const [address, setAddress] = useState("");
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const inputId = useId();

  if (!syncConfigured()) return <p className="text-muted">{t("sync.notConfigured")}</p>;

  const attempt = async (action: () => Promise<void>) => {
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    }
  };

  if (status !== "off") {
    return (
      <div className="grid gap-3">
        <p>{t("sync.signedInAs", { email: email ?? "" })}</p>
        <p className="text-sm text-muted">{t(`sync.status.${status}`)}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void attempt(async () => (await service()).syncNow())}>
            <RefreshCw aria-hidden="true" className="size-4" />
            {t("sync.now")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const keep = window.confirm(t("sync.keepConfirm"));
              void attempt(async () => (await service()).signOutOfSync(keep));
            }}
          >
            <LogOut aria-hidden="true" className="size-4" />
            {t("sync.signOut")}
          </Button>
        </div>
        {failed ? <p className="text-sm text-danger">{t("sync.failed")}</p> : null}
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <p>{t("sync.body")}</p>
      <Button
        variant="primary"
        className="w-fit"
        onClick={() =>
          void attempt(async () => {
            const s = await service();
            await s.startSync();
            await s.signInWithGoogle();
          })
        }
      >
        <Cloud aria-hidden="true" className="size-4" />
        {t("sync.google")}
      </Button>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void attempt(async () => {
            const s = await service();
            await s.startSync();
            await s.sendEmailLink(address.trim());
            setSent(true);
          });
        }}
      >
        <div className="grid flex-1 gap-1">
          <label htmlFor={inputId} className="text-sm font-medium">
            {t("sync.email")}
          </label>
          <input
            id={inputId}
            type="email"
            autoComplete="email"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border border-line bg-paper px-3 py-2"
          />
        </div>
        <Button type="submit">{t("sync.sendLink")}</Button>
      </form>
      {sent ? <p role="status">{t("sync.linkSent")}</p> : null}
      {failed ? <p className="text-sm text-danger">{t("sync.failed")}</p> : null}
      <p className="text-sm text-muted">{t("sync.privacy")}</p>
    </div>
  );
}
