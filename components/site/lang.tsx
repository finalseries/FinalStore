"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, useSyncExternalStore } from "react";
import { LanguagesIcon, XIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import type { Lang } from "@/lib/catalog/types";
import { barePath, htmlLang, i18n, localePath } from "@/lib/i18n";
import { saveLanguage, savedLanguage } from "@/lib/language";
import { cn } from "@/lib/utils";

const LangContext = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** For client components. Server components call `i18n(lang)` instead. */
export const useI18n = () => i18n(useContext(LangContext));

/** A link that stays in the current language. Addresses are written without the language prefix. */
export function Link({ href, ...props }: Omit<React.ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={localePath(useContext(LangContext), href)} {...props} />;
}

/** Opens this same page in the other language, with its filters, and remembers that choice. A plain link, because the whole document changes. */
function OtherLanguage({ className, children }: { className?: string; children: React.ReactNode }) {
  const other: Lang = useContext(LangContext) === "en" ? "zh" : "en";
  const path = localePath(other, barePath(usePathname()));
  return (
    <a
      href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`}
      hrefLang={htmlLang[other]}
      lang={htmlLang[other]}
      onClick={(e) => {
        e.currentTarget.search = window.location.search;
        saveLanguage(other);
      }}
      onAuxClick={(e) => {
        // The middle button opens a new tab.
        if (e.button === 1) saveLanguage(other);
      }}
      className={className}
    >
      {children}
    </a>
  );
}

export function LanguageSwitch({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <OtherLanguage
      className={cn(buttonVariants({ variant: "ghost" }), "h-11 gap-1.5 rounded-full px-3 text-[15px] font-bold", className)}
    >
      <LanguagesIcon aria-hidden className="size-5" />
      {t("中文", "English")}
    </OtherLanguage>
  );
}

const HINT = "finalstore:language-hint";
const never = () => () => {};

function prefersChinese() {
  try {
    return /^zh\b/i.test(navigator.language) && savedLanguage() === null && window.localStorage.getItem(HINT) === null;
  } catch {
    return false;
  }
}

/** Tells visitors whose browser is set to Chinese that a Chinese version exists, until they pick a language. Never redirects. */
export function LanguageHint() {
  const { lang } = useI18n();
  const wanted = useSyncExternalStore(never, prefersChinese, () => false);
  const [closed, setClosed] = useState(false);
  if (lang !== "en" || !wanted || closed) return null;
  return (
    <div lang={htmlLang.zh} className="bg-primary-soft text-[15px]">
      <div className="page-x flex min-h-12 items-center justify-between gap-3">
        <p>
          這個網站有中文版。
          <OtherLanguage className="ml-1 font-bold text-primary underline underline-offset-4">看中文版</OtherLanguage>
        </p>
        <button
          type="button"
          aria-label="關閉"
          onClick={() => {
            setClosed(true);
            try {
              window.localStorage.setItem(HINT, "closed");
            } catch {
              // It only shows again on the next visit.
            }
          }}
          className="grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-background/60 focus-visible:ring-3 focus-visible:ring-ring"
        >
          <XIcon aria-hidden className="size-4.5" />
        </button>
      </div>
    </div>
  );
}
