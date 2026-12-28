"use client";

import Link from "next/link";
import { SearchIcon, ShuffleIcon } from "lucide-react";

import { useOpenSearch } from "@/components/site/search";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NotFoundActions() {
  const openSearch = useOpenSearch();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button className="h-12 rounded-full px-6 text-base font-bold" onClick={() => openSearch()}>
          <SearchIcon aria-hidden className="size-4.5" />
          搜尋開源軟體
        </Button>
        <Link
          href="/explore/"
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "h-12 rounded-full bg-primary-soft px-6 text-base font-bold text-primary hover:bg-primary-soft/75",
          )}
        >
          <ShuffleIcon aria-hidden className="size-4.5" />
          隨機探索一套
        </Link>
        <Link
          href="/apps/"
          className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full px-6 text-base font-bold")}
        >
          看全部軟體
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>常去頁面：</span>
        <Link href="/alternatives/" className="rounded-full bg-muted px-3 py-1 font-semibold text-foreground hover:bg-accent">
          找付費軟體替代品
        </Link>
        <Link href="/rank/" className="rounded-full bg-muted px-3 py-1 font-semibold text-foreground hover:bg-accent">
          熱門排行榜
        </Link>
        <Link href="/self-hosted/" className="rounded-full bg-muted px-3 py-1 font-semibold text-foreground hover:bg-accent">
          自架服務
        </Link>
      </div>
    </div>
  );
}
