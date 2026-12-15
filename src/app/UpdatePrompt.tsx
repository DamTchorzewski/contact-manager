import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useRegisterSW } from "virtual:pwa-register/react";

/**
 * Registers the service worker and asks before a new version takes over, so an edit in progress is never lost
 * to a reload (ADR 0001).
 */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  // "ready offline" is only news: it goes away by itself, so it never sits over the editor's save bar
  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const timer = window.setTimeout(() => setOfflineReady(false), 5000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [offlineReady, needRefresh, setOfflineReady]);

  if (!needRefresh && !offlineReady) return null;
  const close = () => {
    setNeedRefresh(false);
    setOfflineReady(false);
  };

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-40 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-line bg-card p-3 shadow-lg md:bottom-6"
    >
      <p className="flex-1 text-sm">{needRefresh ? t("app.updateReady") : t("app.offlineReady")}</p>
      {needRefresh ? (
        <button
          type="button"
          className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink"
          onClick={() => void updateServiceWorker(true)}
        >
          {t("app.reload")}
        </button>
      ) : null}
      <button
        type="button"
        className="rounded-lg px-2 py-1.5 text-sm text-muted hover:text-ink"
        onClick={close}
      >
        {t("app.dismiss")}
      </button>
    </div>
  );
}
