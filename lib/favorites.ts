"use client";

import { useSyncExternalStore } from "react";

const KEY = "finalstore:favorites";
const none: string[] = [];
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: none };
/** Used when the browser blocks storage, so the button still works until the page closes. */
let memory: string | null = null;
const listeners = new Set<() => void>();

function raw() {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function read(): string[] {
  const value = raw();
  if (value === cache.raw) return cache.ids;
  let ids = none;
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    if (Array.isArray(parsed)) ids = parsed.filter((id): id is string => typeof id === "string");
  } catch {
    // Damaged data counts as an empty list.
  }
  cache = { raw: value, ids };
  return ids;
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Newest first. Kept only in this browser. */
export const useFavorites = () => useSyncExternalStore(subscribe, read, () => none);

/** Returns whether the app is a favourite afterwards. */
export function toggleFavorite(id: string) {
  const ids = read();
  const add = !ids.includes(id);
  const next = JSON.stringify(add ? [id, ...ids] : ids.filter((x) => x !== id));
  memory = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // Private windows can refuse storage; `memory` still holds the list.
  }
  listeners.forEach((l) => l());
  return add;
}
