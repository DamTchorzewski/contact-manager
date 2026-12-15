import { Cloud, CloudOff, RefreshCw, TriangleAlert, WifiOff } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { cn } from "@/lib/cn";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { onlineChanged } from "@/store/syncSlice";

/** Online/offline and the sync state, always in view; links to the sync settings. */
export function SyncIndicator({ className }: { className?: string }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { online, status } = useAppSelector((s) => s.sync);

  useEffect(() => {
    const on = () => dispatch(onlineChanged(true));
    const off = () => dispatch(onlineChanged(false));
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, [dispatch]);

  const [Icon, text, tone] = !online
    ? [WifiOff, t("sync.indicator.offline"), "text-muted"]
    : status === "off"
      ? [CloudOff, t("sync.indicator.local"), "text-muted"]
      : status === "error"
        ? [TriangleAlert, t("sync.indicator.error"), "text-danger"]
        : status === "synced"
          ? [Cloud, t("sync.indicator.synced"), "text-ink"]
          : [RefreshCw, t("sync.indicator.syncing"), "text-ink"];

  return (
    <Link
      to="/settings#sync"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs font-medium",
        tone,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {text}
    </Link>
  );
}
