import type { Lang } from "@/lib/catalog/types";
import { barePath, localePath } from "@/lib/i18n";

export const LANGUAGE_KEY = "finalstore:language";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const isLang = (value: unknown): value is Lang => value === "en" || value === "zh";

/** The language this visitor picked, or null if they never picked one. */
export function savedLanguage(): Lang | null {
  try {
    const value = window.localStorage.getItem(LANGUAGE_KEY);
    return isLang(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveLanguage(lang: Lang) {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // The choice then only lasts as long as the visitor stays on these pages.
  }
}

/** Opens this same page in another language, in place of this one. */
export function reopenIn(lang: Lang) {
  const { pathname, search, hash } = window.location;
  window.location.replace(base + localePath(lang, barePath(pathname.slice(base.length))) + search + hash);
}

/**
 * Runs at the top of <body>, before anything is drawn, and brings a returning visitor to the language they picked.
 * It is turned into text for an inline script, so it can use nothing from outside itself.
 */
export function restoreLanguage(key: string, lang: string, base: string) {
  try {
    const saved = window.localStorage.getItem(key);
    if ((saved !== "en" && saved !== "zh") || saved === lang) return;
    const { origin, pathname, search, hash } = window.location;
    // They came from a page of this site, so they asked for this language just now, for example in a new tab.
    if (document.referrer.indexOf(`${origin}${base}/`) === 0) return;
    document.documentElement.style.visibility = "hidden";
    const bare = pathname.slice(base.length).replace(/^\/zh(?=\/|$)/, "") || "/";
    window.location.replace(base + (saved === "zh" ? "/zh" : "") + bare + search + hash);
  } catch {
    // Storage is blocked: show the page as it is.
  }
}

export const restoreLanguageScript = (lang: Lang) =>
  `(${restoreLanguage.toString()})(${[LANGUAGE_KEY, lang, base].map((value) => JSON.stringify(value)).join(",")})`;
