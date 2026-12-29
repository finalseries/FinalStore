"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { CheckIcon, DownloadIcon, FolderPlusIcon, Link2Icon, ShuffleIcon } from "lucide-react";
import { toast } from "sonner";

import { AppRow } from "@/components/site/app-row";
import { Link, useI18n } from "@/components/site/lang";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CategoryId } from "@/lib/catalog/types";
import { mergeFavorites, useFavorites } from "@/lib/favorites";
import { buildFavoritesMarkdown, encodeFavoritesParam, parseFavoritesParam } from "@/lib/favorites-share";
import { plural } from "@/lib/i18n";
import { useIndex } from "@/lib/use-index";
import { cn } from "@/lib/utils";

const noop = () => () => {};
function useSharedListParam() {
  return useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get("list") ?? "",
    () => "",
  );
}

export function Favorites() {
  const { lang, t, L } = useI18n();
  const localIds = useFavorites();
  const rawShared = useSharedListParam();
  const [dismissedShared, setDismissedShared] = useState(false);
  const sharedIds = useMemo(
    () => (dismissedShared ? [] : parseFavoritesParam(rawShared)),
    [rawShared, dismissedShared],
  );
  const viewingShared = sharedIds.length > 0;
  const activeIds = viewingShared ? sharedIds : localIds;

  const { index, failed, retry } = useIndex(activeIds.length > 0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | null>(null);

  if (activeIds.length === 0) {
    return (
      <div className="rounded-2xl bg-muted px-6 py-12 text-center">
        <p className="text-xl font-bold">{t("Nothing saved yet", "還沒有收藏")}</p>
        <p className="mt-1.5 text-muted-foreground">
          {t("Tap the heart next to any app to keep it here.", "在軟體列或軟體頁按愛心，就能建立你的個人開源軟體裝機清單。")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/apps/" className={cn(buttonVariants(), "h-12 rounded-xl px-6 text-base font-bold")}>
            {t("Browse all apps", "逛逛全部軟體")}
          </Link>
          <Link
            href="/explore/"
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "h-12 rounded-xl bg-background px-6 text-base font-bold hover:bg-accent",
            )}
          >
            <ShuffleIcon aria-hidden className="size-4.5" />
            {t("Surprise me", "隨機探索")}
          </Link>
        </div>
      </div>
    );
  }

  if (!index) {
    return failed ? (
      <div role="status" className="py-10 text-center text-muted-foreground">
        {t("The apps could not load. Check your connection.", "軟體資料載入失敗，請檢查網路。")}
        <Button variant="secondary" className="ml-3 h-11 rounded-xl px-5" onClick={retry}>
          {t("Try again", "再試一次")}
        </Button>
      </div>
    ) : (
      <div role="status" aria-label={t("Loading favorites", "正在載入收藏")} className="-mx-3 grid gap-x-6 gap-y-2 md:grid-cols-2">
        {Array.from({ length: Math.min(6, activeIds.length) }).map((_, i) => (
          <div key={i} className="flex items-center gap-3.5 p-3">
            <Skeleton className="size-15 shrink-0 rounded-[22%]" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3.5 w-full max-w-56" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const byId = new Map(index.apps.map((a) => [a.id, a]));
  const apps = activeIds.flatMap((id) => byId.get(id) ?? []);
  const gone = activeIds.length - apps.length;
  const missingFromLocal = apps.filter((a) => !localIds.includes(a.id));

  const categories = Array.from(
    apps.reduce((acc, app) => acc.set(app.category, (acc.get(app.category) ?? 0) + 1), new Map<CategoryId, number>()),
    ([id, count]) => ({ id, count }),
  ).sort((a, b) => b.count - a.count);

  const visibleApps =
    categoryFilter && apps.some((a) => a.category === categoryFilter)
      ? apps.filter((a) => a.category === categoryFilter)
      : apps;

  const copyShareUrl = async () => {
    const encoded = encodeFavoritesParam(apps.map((a) => a.id));
    const url = `${window.location.origin}${window.location.pathname}?list=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      toast.success(t("Link copied. Open it on another device to import the list.", "已複製收藏清單分享網址，換電腦打開即可一鍵匯入"));
    } catch {
      toast.error(t("Your browser blocked copying the link.", "瀏覽器不允許自動複製，請手動複製網址。"));
    }
  };

  const exportMarkdown = () => {
    const md = buildFavoritesMarkdown(lang, apps, window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH ?? ""));
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "finalstore-favorites.md";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("Exported as Markdown", "已匯出 Markdown 裝機清單"));
  };

  const exitSharedView = () => {
    setDismissedShared(true);
    window.history.replaceState(null, "", window.location.pathname);
  };

  return (
    <div className="space-y-5">
      {viewingShared && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary-soft p-4">
          <div>
            <p className="font-bold text-foreground">
              {t(`You are viewing a shared list of ${plural(apps.length, "app")}`, `正在檢視分享的開源軟體清單（共 ${apps.length} 套）`)}
            </p>
            <p className="text-[14px] text-muted-foreground">
              {missingFromLocal.length > 0
                ? t(
                    `${missingFromLocal.length} not in your favorites yet.`,
                    `其中有 ${missingFromLocal.length} 套還不在你的瀏覽器收藏裡。`,
                  )
                : t("You have already saved all of them.", "這份清單的所有軟體都已經在你的收藏裡了。")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {missingFromLocal.length > 0 && (
              <Button
                className="h-10 rounded-xl px-4 font-bold"
                onClick={() => {
                  const added = mergeFavorites(apps.map((a) => a.id));
                  toast.success(t(`Added ${plural(added, "app")} to your favorites`, `已匯入 ${added} 套軟體到我的收藏`));
                  exitSharedView();
                }}
              >
                <FolderPlusIcon aria-hidden className="size-4" />
                {t("Save all", "全部收入我的收藏")}
              </Button>
            )}
            <Button variant="secondary" className="h-10 rounded-xl bg-background px-4 font-bold" onClick={exitSharedView}>
              {t("Back to my favorites", "回到我的收藏")}
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-muted/35 p-3.5 sm:px-5">
        <p className="text-base font-extrabold tabular-nums">
          {viewingShared
            ? t(`Shared list: ${plural(apps.length, "app")}`, `分享清單：${apps.length} 套軟體`)
            : t(`${plural(apps.length, "app")} saved`, `已收藏 ${apps.length} 套軟體`)}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" className="h-10 rounded-full px-4 text-[14px] font-bold" onClick={copyShareUrl}>
            {copiedLink ? (
              <CheckIcon aria-hidden className="size-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Link2Icon aria-hidden className="size-4" />
            )}
            {copiedLink ? t("Link copied", "已複製分享網址") : t("Copy share link", "複製分享網址")}
          </Button>
          <Button variant="outline" className="h-10 rounded-full px-4 text-[14px] font-bold" onClick={exportMarkdown}>
            <DownloadIcon aria-hidden className="size-4" />
            {t("Export list (.md)", "匯出裝機清單 (.md)")}
          </Button>
        </div>
      </div>

      {categories.length > 1 && apps.length >= 4 && (
        <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <button
            type="button"
            onClick={() => setCategoryFilter(null)}
            aria-pressed={categoryFilter === null}
            className={cn(
              "h-9 shrink-0 rounded-xl px-3.5 text-[14px] font-bold transition-colors",
              categoryFilter === null ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent",
            )}
          >
            {t("All", "全部")} {apps.length}
          </button>
          {categories.map((c) => {
            const active = categoryFilter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryFilter(active ? null : c.id)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[14px] font-medium transition-colors",
                  active ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent",
                )}
              >
                <span>{L.category[c.id]}</span>
                <span className={cn("text-[13px] tabular-nums", active ? "text-primary-foreground/85" : "text-muted-foreground")}>
                  {c.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <ul className="-mx-3 grid gap-x-6 gap-y-1 md:grid-cols-2 xl:grid-cols-3">
        {visibleApps.map((app) => (
          <li key={app.id} className="min-w-0">
            <AppRow lang={lang} app={app} />
          </li>
        ))}
      </ul>

      {gone > 0 && (
        <p className="mt-4 text-[14px] text-muted-foreground">
          {t(
            `${plural(gone, "saved app")} no longer listed here, or renamed.`,
            `另有 ${gone} 個收藏的軟體已經下架或改名。`,
          )}
        </p>
      )}
    </div>
  );
}
