"use client";

import { useCallback, useEffect, useState } from "react";

/** A hook for a static JSON file, fetched once per visit and only by the parts that need it. */
export function lazyJson<T>(path: string) {
  let pending: Promise<T> | null = null;

  function load() {
    pending ??= fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<T>;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
    return pending;
  }

  return function useLazyJson(enabled = true) {
    const [data, setData] = useState<T | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
      if (!enabled || data) return;
      let current = true;
      load().then(
        (value) => current && setData(value),
        () => current && setFailed(true),
      );
      return () => {
        current = false;
      };
    }, [enabled, data, attempt]);

    const retry = useCallback(() => {
      setFailed(false);
      setAttempt((n) => n + 1);
    }, []);
    return { data, failed, retry };
  };
}
