import type { Metadata } from "next";

import type { Lang } from "@/lib/catalog/types";
import { labels, type Labels } from "@/lib/labels";

/** English is the main version and lives at the root. Chinese lives under /zh/. */
export const localePath = (lang: Lang, path: string) =>
  lang === "zh" && path.startsWith("/") ? `/zh${path}` : path;

/** The same page without its language prefix, so "/zh/apps/" and "/apps/" both give "/apps/". */
export const barePath = (pathname: string) => pathname.replace(/^\/zh(?=\/|$)/, "") || "/";

export const htmlLang: Record<Lang, string> = { en: "en", zh: "zh-Hant-TW" };

export interface I18n {
  lang: Lang;
  /** Both texts stand next to each other where they are used, so neither can be forgotten. */
  t: <T>(en: T, zh: T) => T;
  L: Labels;
}

const all: Record<Lang, I18n> = {
  en: { lang: "en", t: (en) => en, L: labels.en },
  zh: { lang: "zh", t: (_, zh) => zh, L: labels.zh },
};

export const i18n = (lang: Lang) => all[lang];

/** "1 app", "2 apps". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** Page metadata with a canonical address and a link to the other language. */
export function pageMetadata(lang: Lang, path: string, rest: Metadata): Metadata {
  return {
    ...rest,
    alternates: {
      canonical: localePath(lang, path),
      languages: {
        [htmlLang.en]: path,
        [htmlLang.zh]: localePath("zh", path),
        "x-default": path,
      },
    },
  };
}
