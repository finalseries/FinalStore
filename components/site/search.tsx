"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ArrowLeftRightIcon, ClockIcon, SearchIcon, StarIcon } from "lucide-react";

import { useI18n } from "@/components/site/lang";
import { AppIcon } from "@/components/site/app-icon";
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Skeleton } from "@/components/ui/skeleton";
import { searchApps, searchProducts } from "@/lib/catalog/search";
import type { PlatformId } from "@/lib/catalog/types";
import { isReadyToUse } from "@/lib/get-action";
import { localePath, plural, type I18n } from "@/lib/i18n";
import { clearRecentApps, useRecentApps } from "@/lib/recent";
import { useIndex } from "@/lib/use-index";
import { cn } from "@/lib/utils";

const OpenSearch = createContext<(initialQuery?: string) => void>(() => {});

const noop = () => () => {};
const detectApple = () => /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);

function useShortcutLabel() {
  return useSyncExternalStore(noop, () => (detectApple() ? "⌘K" : "Ctrl K"), () => "Ctrl K");
}

function summarizePlatforms(platforms: PlatformId[], { t, L }: I18n): string {
  const desktop = ["windows", "macos", "linux"].every((p) => platforms.includes(p as PlatformId));
  const mobile = platforms.includes("android") || platforms.includes("ios");
  if (desktop && mobile) return t("All platforms", "全平台");
  if (desktop) return t("All desktops", "桌面全平台");
  return platforms
    .slice(0, 2)
    .map((p) => L.platform[p])
    .join(" · ");
}

function Highlight({ text, query }: { text: string; query: string }) {
  const needle = query.trim();
  if (!needle) return text;
  const idx = text.toLowerCase().indexOf(needle.toLowerCase());
  if (idx === -1) return text;
  const end = idx + needle.length;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-xs bg-amber-300/45 px-0.5 font-bold text-foreground dark:bg-amber-400/25">
        {text.slice(idx, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

const popularSlugs = ["notion", "photoshop", "1password", "microsoft-office", "adobe-acrobat", "teamviewer"];
const popularAppIds = [
  "localsend/localsend",
  "obsproject/obs-studio",
  "keepassxreboot/keepassxc",
  "rustdesk/rustdesk",
  "laurent22/joplin",
];

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const i18n = useI18n();
  const { lang, t, L } = i18n;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [wanted, setWanted] = useState(false);
  const { index, failed, retry } = useIndex(wanted);
  const recentIds = useRecentApps();

  const show = useCallback(
    (initialQuery?: string) => {
      if (typeof initialQuery === "string") setQuery(initialQuery);
      setOpen(true);
      setWanted(true);
      if (failed) retry();
    },
    [failed, retry],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  const q = query.trim();
  const recentApps = useMemo(() => {
    if (!index || q) return [];
    const byId = new Map(index.apps.map((a) => [a.id, a]));
    return recentIds.flatMap((id) => byId.get(id) ?? []);
  }, [index, q, recentIds]);

  const { apps, products } = useMemo(() => {
    if (!index) return { apps: [], products: [] };
    if (!q) {
      const byId = new Map(index.apps.map((a) => [a.id, a]));
      const starterApps = popularAppIds.flatMap((id) => byId.get(id) ?? []);
      const fallbackApps = [...index.apps]
        .filter(isReadyToUse)
        .sort((a, b) => b.stars - a.stars)
        .slice(0, 5);
      const topProducts = popularSlugs
        .flatMap((slug) => index.products.find((p) => p.slug === slug) ?? [])
        .slice(0, 5);
      return {
        apps: starterApps.length > 0 ? starterApps : fallbackApps,
        products: topProducts.length > 0 ? topProducts : index.products.slice(0, 5),
      };
    }
    return {
      apps: searchApps(index.apps, index.products, q, index.tags).slice(0, 8),
      products: searchProducts(index.products, q).slice(0, 4),
    };
  }, [index, q]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(localePath(lang, href));
  };

  return (
    <OpenSearch.Provider value={show}>
      {children}
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t("Search apps", "搜尋軟體")}
        description={t("Type an app, a task, or the app you want to replace", "輸入軟體名稱、用途，或你想換掉的軟體")}
        className="top-[10%] sm:max-w-xl"
      >
        <Command shouldFilter={false} loop>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={t("Notion, photo library, video editor, PDF…", "例如 Notion、相簿、剪片、修圖、PDF…")}
            className="text-base"
          />
          <CommandList className="max-h-[min(64dvh,500px)]">
            {!index && !failed && (
              <div className="space-y-2.5 p-3" role="status" aria-label={t("Loading apps", "正在載入軟體清單")}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 px-2 py-1.5">
                    <Skeleton className="size-8 shrink-0 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-52 max-w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!index && failed && (
              <p className="px-3 py-8 text-center text-muted-foreground" role="status">
                {t(
                  "Search could not load. Check your connection and open it again.",
                  "搜尋資料載入失敗，請檢查網路後再開一次。",
                )}
              </p>
            )}
            {index && q && apps.length === 0 && products.length === 0 && (
              <p className="px-3 py-8 text-center text-muted-foreground" role="status">
                {t(
                  `Nothing found for “${q}”. Try a task instead, such as notes, video or backup.`,
                  `找不到「${q}」。試試用途，例如「筆記」、「剪輯」或「備份」。`,
                )}
              </p>
            )}
            {recentApps.length > 0 && (
              <CommandGroup heading={t("Recently viewed", "最近看過")}>
                {recentApps.map((app) => (
                  <CommandItem
                    key={`recent:${app.id}`}
                    value={`recent:${app.id}`}
                    onSelect={() => go(`/apps/${app.id}/`)}
                    className="min-h-11"
                  >
                    <ClockIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    <AppIcon app={app} className="size-7" />
                    <span className="shrink-0 font-bold">{app.name}</span>
                    <span className="truncate text-muted-foreground">{app.tagline}</span>
                  </CommandItem>
                ))}
                <CommandItem
                  value="recent:clear"
                  onSelect={() => clearRecentApps()}
                  className="min-h-9 justify-center text-[13px] text-muted-foreground"
                >
                  {t("Clear history", "清除最近瀏覽紀錄")}
                </CommandItem>
              </CommandGroup>
            )}
            {products.length > 0 && (
              <CommandGroup heading={q ? t("Replace this app", "換掉這個軟體") : t("Popular apps to replace", "常見付費軟體替代方案")}>
                {products.map((p) => (
                  <CommandItem
                    key={p.slug}
                    value={`product:${p.slug}`}
                    onSelect={() => go(`/alternatives/${p.slug}/`)}
                    className="min-h-11"
                  >
                    <ArrowLeftRightIcon aria-hidden className="size-4 shrink-0 text-primary" />
                    <span className="font-bold">
                      <Highlight text={p.name} query={q} />
                    </span>
                    <span className="truncate text-muted-foreground">
                      <Highlight text={p.kind} query={q} /> ·{" "}
                      {t(plural(p.appIds.length, "alternative"), `${p.appIds.length} 個替代品`)}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {apps.length > 0 && (
              <CommandGroup heading={q ? t("Open-source apps", "開源軟體") : t("Everyday open-source apps", "常用開源軟體")}>
                {apps.map((app) => (
                  <CommandItem
                    key={app.id}
                    value={`app:${app.id}`}
                    onSelect={() => go(`/apps/${app.id}/`)}
                    className="min-h-13 items-center gap-3"
                  >
                    <AppIcon app={app} className="size-8" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold">
                          <Highlight text={app.name} query={q} />
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground tabular-nums">
                          <span className="inline-flex items-center gap-0.5 font-semibold text-foreground/80">
                            <StarIcon aria-hidden className="size-3 fill-amber-400 text-amber-500" />
                            {L.count(app.stars)}
                          </span>
                          <span className="max-sm:hidden">· {summarizePlatforms(app.platforms, i18n)}</span>
                        </span>
                      </div>
                      <p className="truncate text-[13px] text-muted-foreground">
                        <Highlight text={app.tagline} query={q} />
                      </p>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {index && q && apps.length > 0 && (
              <CommandGroup>
                <CommandItem
                  value="all"
                  onSelect={() => go(`/apps/?q=${encodeURIComponent(q)}`)}
                  className="min-h-11 font-bold text-primary"
                >
                  {t(`All results for “${q}”`, `看「${q}」的所有搜尋結果`)}
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </OpenSearch.Provider>
  );
}

/** Hook for opening the global search dialog, optionally pre-filled. */
export function useOpenSearch() {
  return useContext(OpenSearch);
}

/** Looks like a search field and opens the dialog. */
export function SearchButton({
  className,
  compact = false,
  placeholder,
}: {
  className?: string;
  compact?: boolean;
  placeholder?: string;
}) {
  const { t } = useI18n();
  const open = useContext(OpenSearch);
  const shortcut = useShortcutLabel();
  return (
    <button
      type="button"
      onClick={() => open()}
      aria-label={compact ? t("Search apps", "搜尋軟體") : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-xl bg-muted text-left text-muted-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring",
        compact ? "size-11 justify-center bg-transparent text-foreground" : "min-h-12 px-4 text-[15px]",
        className,
      )}
    >
      <SearchIcon aria-hidden className="size-5 shrink-0" />
      {!compact && (
        <>
          <span className="flex-1 truncate">{placeholder ?? t("Search apps", "搜尋軟體")}</span>
          <kbd className="hidden rounded-md border border-border bg-background px-1.5 py-0.5 font-sans text-[13px] font-medium text-foreground/80 sm:block">
            {shortcut}
          </kbd>
        </>
      )}
    </button>
  );
}
