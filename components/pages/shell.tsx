import type { Metadata, Viewport } from "next";
import { Figtree, Noto_Sans_TC } from "next/font/google";

import { AccountSync } from "@/components/site/account";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { LangProvider, LanguageHint } from "@/components/site/lang";
import { SearchProvider } from "@/components/site/search";
import { ThemeProvider } from "@/components/site/theme";
import { Toaster } from "@/components/ui/sonner";
import { getCatalogDate } from "@/lib/catalog";
import type { Lang } from "@/lib/catalog/types";
import { htmlLang, i18n } from "@/lib/i18n";
import { restoreLanguageScript } from "@/lib/language";
import { site } from "@/lib/site";

import "@/app/globals.css";

const latin = Figtree({ variable: "--font-latin", subsets: ["latin"], display: "swap" });
const chinese = Noto_Sans_TC({ variable: "--font-tc", subsets: ["latin"], display: "swap", preload: false });

export const shellMetadata = (lang: Lang): Metadata => ({
  metadataBase: new URL(site.url),
  title: { default: site.title[lang], template: `%s | ${site.name}` },
  description: site.description[lang],
  openGraph: { siteName: site.name, locale: lang === "en" ? "en_US" : "zh_TW", type: "website" },
});

export const shellViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1013" },
  ],
};

/**
 * The whole document. Each language has its own root layout, so <html lang> is right in both.
 * `oneLanguage`: this page has no version in the other language to open.
 */
export function Shell({ lang, oneLanguage, children }: { lang: Lang; oneLanguage?: boolean; children: React.ReactNode }) {
  const { t } = i18n(lang);
  return (
    <html lang={htmlLang[lang]} suppressHydrationWarning className={`${latin.variable} ${chinese.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        {!oneLanguage && <script dangerouslySetInnerHTML={{ __html: restoreLanguageScript(lang) }} />}
        <ThemeProvider>
          <LangProvider lang={lang}>
            <SearchProvider>
              <a
                href="#main"
                className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
              >
                {t("Skip to main content", "跳到主要內容")}
              </a>
              <LanguageHint />
              {site.accountUrl && !oneLanguage && <AccountSync />}
              <Header />
              <main id="main" className="flex-1">
                {children}
              </main>
              <Footer lang={lang} updated={getCatalogDate()} />
            </SearchProvider>
            <Toaster />
          </LangProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
