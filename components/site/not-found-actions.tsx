"use client";

import { SearchIcon, ShuffleIcon } from "lucide-react";

import { Link } from "@/components/site/lang";
import { useOpenSearch } from "@/components/site/search";
import { Button, buttonVariants } from "@/components/ui/button";
import { saveLanguage } from "@/lib/language";
import { cn } from "@/lib/utils";

export function NotFoundActions() {
  const openSearch = useOpenSearch();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button className="h-12 rounded-full px-6 text-base font-bold" onClick={() => openSearch()}>
          <SearchIcon aria-hidden className="size-4.5" />
          Search apps
        </Button>
        <Link
          href="/explore/"
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "h-12 rounded-full bg-primary-soft px-6 text-base font-bold text-primary hover:bg-primary-soft/75",
          )}
        >
          <ShuffleIcon aria-hidden className="size-4.5" />
          Surprise me
        </Link>
        <Link
          href="/apps/"
          className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full px-6 text-base font-bold")}
        >
          All apps
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>Popular pages:</span>
        <Link href="/alternatives/" className="rounded-full bg-muted px-3 py-1 font-semibold text-foreground hover:bg-accent">
          Alternatives
        </Link>
        <Link href="/rank/" className="rounded-full bg-muted px-3 py-1 font-semibold text-foreground hover:bg-accent">
          Rankings
        </Link>
        <Link href="/self-hosted/" className="rounded-full bg-muted px-3 py-1 font-semibold text-foreground hover:bg-accent">
          Self-hosted
        </Link>
      </div>

      <p lang="zh-Hant-TW" className="text-muted-foreground">
        找不到這個頁面。
        <a
          href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/zh/`}
          onClick={() => saveLanguage("zh")}
          className="ml-1 font-semibold text-primary underline underline-offset-4"
        >
          回中文首頁
        </a>
      </p>
    </div>
  );
}
