"use client";

import { useCallback, useEffect, useState } from "react";

import type { AppSummary, Product, Tag } from "@/lib/catalog/types";

export interface SearchIndex {
  apps: AppSummary[];
  products: Product[];
  tags: Tag[];
}

let pending: Promise<SearchIndex> | null = null;

function load() {
  pending ??= fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/search-index.json`)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<SearchIndex>;
    })
    .catch((error) => {
      pending = null;
      throw error;
    });
  return pending;
}

/** The whole catalog, fetched once per visit and only by the parts that need it. */
export function useIndex(enabled = true) {
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || index) return;
    let current = true;
    load().then(
      (data) => current && setIndex(data),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [enabled, index, attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);
  return { index, failed, retry };
}
