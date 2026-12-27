"use client";

import type { AppSummary, Product, Tag } from "@/lib/catalog/types";
import { lazyJson } from "@/lib/lazy-json";

export interface SearchIndex {
  apps: AppSummary[];
  products: Product[];
  tags: Tag[];
}

const useSearchIndex = lazyJson<SearchIndex>("/search-index.json");

/** The whole catalog without descriptions. */
export function useIndex(enabled = true) {
  const { data: index, failed, retry } = useSearchIndex(enabled);
  return { index, failed, retry };
}
