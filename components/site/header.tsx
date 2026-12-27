"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { HeartIcon, MenuIcon } from "lucide-react";

import { SearchButton } from "@/components/site/search";
import { ThemeToggle } from "@/components/site/theme";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { moreNav, nav, site } from "@/lib/site";
import { cn } from "@/lib/utils";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isCurrent = (href: string) => pathname.startsWith(href.replace(/\/$/, ""));

  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="page-x flex h-16 items-center gap-2 sm:h-18">
        <Link
          href="/"
          className="mr-4 flex min-h-11 items-center gap-2 rounded-lg text-[22px] font-extrabold tracking-[-0.01em] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {site.name}
        </Link>
        <nav aria-label="主選單" className="hidden items-center md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(item.href) ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-lg px-2 font-semibold whitespace-nowrap outline-none lg:px-3 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                isCurrent(item.href) ? "text-primary" : "text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center">
          <SearchButton className="mr-1 hidden min-h-11 w-60 lg:flex xl:w-90" />
          <SearchButton compact className="lg:hidden" />
          <Link
            href="/favorites/"
            aria-label="我的收藏"
            aria-current={isCurrent("/favorites/") ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "size-11 aria-[current=page]:text-primary max-sm:hidden",
            )}
          >
            <HeartIcon className="size-5" />
          </Link>
          <ThemeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={<Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label="開啟選單" />}
            >
              <MenuIcon className="size-5" />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>選單</SheetTitle>
              </SheetHeader>
              <nav aria-label="手機選單" className="grid px-2">
                {[...nav, ...moreNav].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isCurrent(item.href) ? "page" : undefined}
                    className="flex min-h-12 items-center rounded-lg px-3 text-lg font-bold hover:bg-muted aria-[current=page]:text-primary"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
