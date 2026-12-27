"use client";

import Link from "next/link";

import { AppRow } from "@/components/site/app-row";
import { FavoriteButton } from "@/components/site/favorite-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { useFavorites } from "@/lib/favorites";
import { useIndex } from "@/lib/use-index";
import { cn } from "@/lib/utils";

export function Favorites() {
  const ids = useFavorites();
  const { index, failed, retry } = useIndex(ids.length > 0);

  if (ids.length === 0) {
    return (
      <div className="rounded-2xl bg-muted px-6 py-10 text-center">
        <p className="text-xl font-extrabold">還沒有收藏</p>
        <p className="mt-1 text-muted-foreground">在軟體頁按「收藏」，就會出現在這裡。</p>
        <Link href="/apps/" className={cn(buttonVariants(), "mt-5 h-12 rounded-full px-6 text-base")}>
          逛逛全部軟體
        </Link>
      </div>
    );
  }
  if (!index) {
    return (
      <div role="status" className="py-10 text-center text-muted-foreground">
        {failed ? "軟體資料載入失敗，請檢查網路。" : "正在載入收藏"}
        {failed && (
          <Button variant="secondary" className="ml-3 h-11 rounded-full px-5" onClick={retry}>
            再試一次
          </Button>
        )}
      </div>
    );
  }

  const apps = ids.flatMap((id) => index.apps.find((a) => a.id === id) ?? []);
  const gone = ids.length - apps.length;
  return (
    <>
      <ul className="-mx-3 grid gap-x-6 gap-y-1 md:grid-cols-2">
        {apps.map((app) => (
          <li key={app.id} className="flex min-w-0 items-center gap-1">
            <div className="min-w-0 flex-1">
              <AppRow app={app} />
            </div>
            <FavoriteButton id={app.id} name={app.name} compact />
          </li>
        ))}
      </ul>
      {gone > 0 && <p className="mt-6 text-muted-foreground">另有 {gone} 個收藏的軟體已經下架或改名。</p>}
    </>
  );
}
