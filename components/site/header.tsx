"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { HeartIcon, MenuIcon } from "lucide-react";

import { AccountLink } from "@/components/site/account";
import { LanguageSwitch, Link, useI18n } from "@/components/site/lang";
import { SearchButton } from "@/components/site/search";
import { ThemeToggle } from "@/components/site/theme";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useFavorites } from "@/lib/favorites";
import { barePath } from "@/lib/i18n";
import { moreNav, nav, site } from "@/lib/site";
import { cn } from "@/lib/utils";

function BrandMark() {
  return (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-[7px] bg-primary text-primary-foreground shadow-2xs"
    >
      <svg viewBox="0 0 32 32" className="size-5 fill-current">
        <path d="M10 7.5h13v4.2h-8.3v3.5h7.3v4.1h-7.3v5.2H10z" />
      </svg>
    </span>
  );
}

export function Header() {
  const { lang, t } = useI18n();
  const pathname = barePath(usePathname());
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const favCount = useFavorites().length;
  const isCurrent = (href: string) => pathname.startsWith(href.replace(/\/$/, ""));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md transition-[border-color,box-shadow] supports-backdrop-filter:bg-background/75",
        scrolled ? "border-border shadow-2xs" : "border-transparent",
      )}
    >
      <div className="page-x flex h-16 items-center gap-2 sm:h-18">
        <Link
          href="/"
          className="mr-3 flex min-h-11 items-center gap-2.5 rounded-lg text-[21px] font-extrabold tracking-[-0.01em] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:mr-4 sm:text-[22px]"
        >
          <BrandMark />
          {site.name}
        </Link>
        <nav aria-label={t("Main", "主選單")} className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {nav.map((item) => {
            const active = isCurrent(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center rounded-full px-2.5 text-[15px] font-bold whitespace-nowrap transition-colors outline-none xl:px-3.5 focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "bg-primary-soft text-primary"
                    : "text-foreground/85 hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label[lang]}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-0.5">
          <SearchButton className="mr-1 hidden min-h-11 w-62 xl:flex 2xl:w-88" />
          <SearchButton compact className="xl:hidden" />
          <Link
            href="/favorites/"
            aria-label={favCount > 0 ? t(`Favorites (${favCount})`, `我的收藏（${favCount} 個）`) : t("Favorites", "我的收藏")}
            aria-current={isCurrent("/favorites/") ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: "ghost", size: favCount > 0 ? "sm" : "icon" }),
              favCount > 0
                ? "h-10 gap-1.5 rounded-full px-3 font-bold"
                : "size-11 max-sm:hidden",
              isCurrent("/favorites/") && "bg-primary-soft text-primary",
            )}
          >
            <HeartIcon className={cn("size-5", favCount > 0 && "fill-rose-500 text-rose-500")} />
            {favCount > 0 && <span className="text-[13px] tabular-nums">{favCount}</span>}
          </Link>
          {site.accountUrl && <AccountLink current={isCurrent("/account/")} className="max-sm:hidden" />}
          <LanguageSwitch className="max-sm:hidden" />
          <ThemeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={<Button variant="ghost" size="icon" className="size-11 lg:hidden" aria-label={t("Open menu", "開啟選單")} />}
            >
              <MenuIcon className="size-5" />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2.5">
                  <BrandMark />
                  {site.name}
                </SheetTitle>
              </SheetHeader>
              <nav aria-label={t("Menu", "手機選單")} className="grid gap-1 px-2">
                {[...nav, ...moreNav].map((item) => {
                  const active = isCurrent(item.href);
                  const isFav = item.href === "/favorites/";
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center justify-between rounded-xl px-3.5 text-lg font-bold transition-colors",
                        active ? "bg-primary-soft text-primary" : "hover:bg-muted",
                      )}
                    >
                      <span>{item.label[lang]}</span>
                      {isFav && favCount > 0 && (
                        <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-sm font-extrabold text-rose-600 tabular-nums dark:text-rose-400">
                          {favCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
                <LanguageSwitch className="mt-1 h-12 justify-start rounded-xl px-3.5 text-lg sm:hidden" />
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
