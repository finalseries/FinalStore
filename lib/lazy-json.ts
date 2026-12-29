"use client";

import { useCallback, useEffect, useState } from "react";

import { useI18n } from "@/components/site/lang";
import { localePath } from "@/lib/i18n";

/** A hook for a static JSON file in the current language, fetched once per visit and only when needed. */
export function lazyJson<T>(path: string) {
  const pending = new Map<string, Promise<T>>();

  function load(url: string) {
    let request = pending.get(url);
    if (!request) {
      request = fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json() as Promise<T>;
        })
        .catch((error) => {
          pending.delete(url);
          throw error;
        });
      pending.set(url, request);
    }
    return request;
  }

  return function useLazyJson(enabled = true) {
    const { lang } = useI18n();
    const url = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${localePath(lang, path)}`;
    const [data, setData] = useState<T | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
      if (!enabled || data) return;
      let current = true;
      load(url).then(
        (value) => current && setData(value),
        () => current && setFailed(true),
      );
      return () => {
        current = false;
      };
    }, [enabled, data, attempt, url]);

    const retry = useCallback(() => {
      setFailed(false);
      setAttempt((n) => n + 1);
    }, []);
    return { data, failed, retry };
  };
}
