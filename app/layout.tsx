import type { Metadata, Viewport } from "next";
import { Figtree, Noto_Sans_TC } from "next/font/google";

import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { SearchProvider } from "@/components/site/search";
import { ThemeProvider } from "@/components/site/theme";
import { Toaster } from "@/components/ui/sonner";
import { getCatalogDate } from "@/lib/catalog";
import { site } from "@/lib/site";

import "./globals.css";

const latin = Figtree({ variable: "--font-latin", subsets: ["latin"], display: "swap" });
const chinese = Noto_Sans_TC({ variable: "--font-tc", subsets: ["latin"], display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, locale: "zh_TW", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1013" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-TW" suppressHydrationWarning className={`${latin.variable} ${chinese.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider>
          <SearchProvider>
            <a
              href="#main"
              className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              跳到主要內容
            </a>
            <Header />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer updated={getCatalogDate()} />
          </SearchProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
