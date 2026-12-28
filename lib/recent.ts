"use client";

import { useSyncExternalStore } from "react";

const KEY = "finalstore:recent";
const MAX = 6;
const none: string[] = [];
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: none };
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
    if (Array.isArray(parsed)) ids = parsed.filter((id): id is string => typeof id === "string").slice(0, MAX);
  } catch {
    ids = none;
  }
  cache = { raw: value, ids };
  return ids;
}

function write(ids: string[]) {
  const next = JSON.stringify(ids.slice(0, MAX));
  memory = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // Ignore storage errors in private mode.
  }
  listeners.forEach((l) => l());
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

export const useRecentApps = () => useSyncExternalStore(subscribe, read, () => none);

export function recordRecentApp(id: string) {
  const current = read();
  if (current[0] === id) return;
  write([id, ...current.filter((x) => x !== id)]);
}

export function clearRecentApps() {
  write([]);
}
