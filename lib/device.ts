"use client";

import { useSyncExternalStore } from "react";

import type { Asset } from "@/lib/catalog/types";

export type DevicePlatform = Asset["platform"];

export const DEVICE_PLATFORMS: readonly DevicePlatform[] = ["windows", "macos", "linux", "android", "ios"];

export function detectSystemDevice(): DevicePlatform | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  // iPadOS desktop Safari reports Macintosh with multi-touch support.
  if (/macintosh|mac os/i.test(ua) && navigator.maxTouchPoints > 1) return "ios";
  if (/windows/i.test(ua)) return "windows";
  if (/mac os|macintosh/i.test(ua)) return "macos";
  if (/linux|x11/i.test(ua)) return "linux";
  return null;
}

const never = () => () => {};

/** Detected visitor OS (`null` on the server). */
export function useDevice(): DevicePlatform | null {
  return useSyncExternalStore(never, detectSystemDevice, () => null);
}
