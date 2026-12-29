"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";

import type { I18n } from "@/lib/i18n";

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

function write(ids: string[]) {
  const unique = [...new Set(ids)];
  const next = JSON.stringify(unique);
  memory = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // Private windows can refuse storage; `memory` still holds the list.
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

/** Newest first. Kept only in this browser. */
export const useFavorites = () => useSyncExternalStore(subscribe, read, () => none);

export function setFavorites(ids: string[]) {
  write(ids);
}

/** Merges imported IDs into existing favorites and returns how many new apps were added. */
export function mergeFavorites(incoming: readonly string[]): number {
  const current = read();
  const existing = new Set(current);
  const added = incoming.filter((id) => !existing.has(id));
  if (added.length > 0) write([...added, ...current]);
  return added.length;
}

/** Returns whether the app is a favourite afterwards. */
export function toggleFavorite(id: string) {
  const ids = read();
  const add = !ids.includes(id);
  write(add ? [id, ...ids] : ids.filter((x) => x !== id));
  return add;
}

/** Toggles favorite and offers an immediate undo toast on removal. */
export function toggleFavoriteWithToast(id: string, name: string, t: I18n["t"]) {
  const previous = read();
  const added = toggleFavorite(id);
  if (added) {
    toast.success(t(`Saved ${name}`, `已收藏 ${name}`));
  } else {
    toast(t(`Removed ${name}`, `已從收藏移除 ${name}`), {
      action: {
        label: t("Undo", "復原"),
        onClick: () => {
          write(previous);
          toast.success(t(`${name} is back`, `已復原 ${name}`));
        },
      },
    });
  }
  return added;
}
