import { useCallback, useEffect, useState } from "react";

export type PersistState = "persisted" | "not-persisted" | "unknown";

/** Whether the browser promised not to evict the data, and a way to ask for it (plan.md, Risks). */
export function useStoragePersistence() {
  const [state, setState] = useState<PersistState>("unknown");

  useEffect(() => {
    let alive = true;
    if (!("storage" in navigator) || typeof navigator.storage.persisted !== "function") return;
    void navigator.storage.persisted().then((yes) => {
      if (alive) setState(yes ? "persisted" : "not-persisted");
    });
    return () => {
      alive = false;
    };
  }, []);

  const ask = useCallback(async () => {
    if (!("storage" in navigator) || typeof navigator.storage.persist !== "function") return;
    setState((await navigator.storage.persist()) ? "persisted" : "not-persisted");
  }, []);

  return { state, ask };
}
