"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpIcon, SearchIcon, XIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
import { Choice } from "@/components/site/choice";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { searchApps } from "@/lib/catalog/search";
import {
  CATEGORY_IDS,
  PLATFORM_IDS,
  type AppSummary,
  type CategoryId,
  type PlatformId,
  type SourceId,
  type Tag,
} from "@/lib/catalog/types";
import { useDevice } from "@/lib/device";
import { categoryLabels, formatDate, platformLabels, sourceLabels } from "@/lib/labels";
import { byRecommended } from "@/lib/recommended";
import { useIndex } from "@/lib/use-index";

const PAGE = 60;
const DEPTH_KEY = "finalstore:apps-depth";

const sorts = {
  stars: "最多星",
  recommended: "最多推薦",
  updated: "最近更新",
  added: "最新收錄",
  name: "名稱",
} as const;
type Sort = keyof typeof sorts;

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | null =>
  allowed.includes(value as T) ? (value as T) : null;

function readSavedDepth(key: string): number {
  if (typeof window === "undefined") return PAGE;
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(DEPTH_KEY) ?? "null") as {
      key?: string;
      count?: number;
    } | null;
    if (parsed?.key === key && typeof parsed.count === "number" && parsed.count >= PAGE) {
      return parsed.count;
    }
  } catch {
    // Ignore storage errors.
  }
  return PAGE;
}

/** Filters live in the address, so a filtered list can be shared and survives going back. */
export function AppBrowser({
  top,
  total,
  tags,
  platforms,
  categories,
  sources,
}: {
  /** The first page of the plain list, shown until the full catalog has loaded. */
  top: AppSummary[];
  total: number;
  tags: Tag[];
  platforms: PlatformId[];
  categories: CategoryId[];
  sources: SourceId[];
}) {
  const params = useSearchParams();
  const device = useDevice();
  const { index, failed, retry } = useIndex();
  const query = params.get("q") ?? "";
  const platform = pick<PlatformId>(params.get("platform"), PLATFORM_IDS);
  const category = pick<CategoryId>(params.get("category"), CATEGORY_IDS);
  const source = pick<SourceId>(params.get("source"), sources);
  const tag = tags.find((t) => t.id === params.get("tag")) ?? null;
  const language = params.get("language");
  const sort = pick<Sort>(params.get("sort"), Object.keys(sorts) as Sort[]);

  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const s = next.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
  };

  const filtered = Boolean(query || platform || category || source || tag || language);
  const clear = () =>
    set({ q: null, platform: null, category: null, source: null, tag: null, language: null, sort: null });

  const baseMatches = useMemo(() => {
    if (!index) return null;
    let list = query.trim() ? searchApps(index.apps, index.products, query, index.tags) : index.apps;
    if (tag) list = list.filter((a) => a.tags.includes(tag.id));
    if (language) list = list.filter((a) => a.language === language);
    return list;
  }, [index, query, tag, language]);

  const counts = useMemo(() => {
    if (!baseMatches) return null;
    const matchOther = (a: AppSummary, skip: "platform" | "category" | "source") =>
      (skip === "platform" || !platform || a.platforms.includes(platform)) &&
      (skip === "category" || !category || a.category === category) &&
      (skip === "source" || !source || a.sources.some((s) => s.source === source));

    const pCounts = new Map<string, number>();
    const cCounts = new Map<string, number>();
    const sCounts = new Map<string, number>();

    for (const app of baseMatches) {
      if (matchOther(app, "platform")) {
        for (const p of app.platforms) pCounts.set(p, (pCounts.get(p) ?? 0) + 1);
      }
      if (matchOther(app, "category")) {
        cCounts.set(app.category, (cCounts.get(app.category) ?? 0) + 1);
      }
      if (matchOther(app, "source")) {
        const seen = new Set(app.sources.map((s) => s.source));
        for (const src of seen) sCounts.set(src, (sCounts.get(src) ?? 0) + 1);
      }
    }
    return { platform: pCounts, category: cCounts, source: sCounts };
  }, [baseMatches, platform, category, source]);

  const found = useMemo(() => {
    if (!baseMatches) return null;
    let list = baseMatches;
    if (platform) list = list.filter((a) => a.platforms.includes(platform));
    if (category) list = list.filter((a) => a.category === category);
    if (source) list = list.filter((a) => a.sources.some((s) => s.source === source));
    // With a query and no chosen order, keep the search's own relevance ranking.
    if (!sort && query.trim()) return list;
    return [...list].sort((a, b) => {
      if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
      if (sort === "added") return b.addedAt.localeCompare(a.addedAt) || b.stars - a.stars;
      if (sort === "recommended") return byRecommended(a, b);
      if (sort === "name") return a.name.localeCompare(b.name, "zh-TW");
      return b.stars - a.stars;
    });
  }, [baseMatches, query, platform, category, source, sort]);

  const list = found ?? (filtered || (sort && sort !== "stars") ? null : top);
  const key = [query, platform, category, source, tag?.id, language, sort].join("|");
  const [more, setMore] = useState<{ key: string; count: number }>(() => ({
    key,
    count: readSavedDepth(key),
  }));
  const count = more.key === key ? more.count : readSavedDepth(key);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(DEPTH_KEY, JSON.stringify({ key, count }));
    } catch {
      // Ignore storage errors.
    }
  }, [key, count]);

  // Put the visitor's detected OS first in the platform dropdown without silently hiding apps.
  const orderedPlatforms = useMemo(() => {
    if (!device || !platforms.includes(device)) return platforms;
    return [device, ...platforms.filter((p) => p !== device)];
  }, [platforms, device]);

  // Concrete single-click ways out of an empty filter combination.
  const suggestions = useMemo(() => {
    if (!found || found.length > 0 || !counts) return [];
    const out: { label: string; apply: () => void }[] = [];
    if (platform) {
      const without = counts.platform.size > 0 ? (baseMatches?.filter((a) => (!category || a.category === category) && (!source || a.sources.some((s) => s.source === source))).length ?? 0) : 0;
      if (without > 0) out.push({ label: `不限平台（${without} 個）`, apply: () => set({ platform: null }) });
    }
    if (category) {
      const without = baseMatches?.filter((a) => (!platform || a.platforms.includes(platform)) && (!source || a.sources.some((s) => s.source === source))).length ?? 0;
      if (without > 0) out.push({ label: `不限用途（${without} 個）`, apply: () => set({ category: null }) });
    }
    if (source) {
      const without = baseMatches?.filter((a) => (!platform || a.platforms.includes(platform)) && (!category || a.category === category)).length ?? 0;
      if (without > 0) out.push({ label: `不限推薦來源（${without} 個）`, apply: () => set({ source: null }) });
    }
    return out;
  }, [found, counts, platform, category, source, baseMatches]);

  return (
    <div className="page-x py-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <InputGroup className="h-11 min-w-60 flex-1 rounded-xl border-input bg-background pl-1.5 sm:max-w-md">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            id="app-query"
            type="search"
            aria-label="搜尋軟體"
            placeholder="搜尋名稱、用途，或想換掉的付費軟體…"
            className="text-[15px]!"
            value={query}
            onChange={(e) => set({ q: e.target.value })}
          />
        </InputGroup>

        <div className="flex flex-wrap items-center gap-2">
          <Choice
            label="平台"
            all="所有平台"
            value={platform}
            onChange={(v) => set({ platform: v })}
            options={orderedPlatforms.map((p) => ({
              value: p,
              label: platformLabels[p],
              hint: p === device ? "這台裝置" : undefined,
              count: counts?.platform.get(p),
            }))}
          />
          <Choice
            label="用途"
            all="所有用途"
            value={category}
            onChange={(v) => set({ category: v })}
            options={categories.map((c) => ({
              value: c,
              label: categoryLabels[c],
              count: counts?.category.get(c),
            }))}
          />
          <Choice
            label="推薦來源"
            all="所有來源"
            value={source}
            onChange={(v) => set({ source: v })}
            options={sources.map((id) => ({
              value: id,
              label: sourceLabels[id],
              count: counts?.source.get(id),
            }))}
          />
        </div>
      </div>

      <div className="mt-5 mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p aria-live="polite" className="mr-1 text-lg font-bold tabular-nums">
            {found ? `${found.length} 個軟體` : list ? `${total} 個軟體` : "正在篩選…"}
          </p>
          {platform && <Chosen label={platformLabels[platform]} onRemove={() => set({ platform: null })} />}
          {category && <Chosen label={categoryLabels[category]} onRemove={() => set({ category: null })} />}
          {source && <Chosen label={sourceLabels[source]} onRemove={() => set({ source: null })} />}
          {tag && <Chosen label={tag.label} onRemove={() => set({ tag: null })} />}
          {language && <Chosen label={language} onRemove={() => set({ language: null })} />}
          {filtered && (
            <Button variant="ghost" className="h-9 rounded-lg px-2.5 text-[14px] text-muted-foreground" onClick={clear}>
              清除全部
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!filtered && (
            <Link
              href="/tags/"
              className="text-[15px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline max-sm:hidden"
            >
              標籤與語言
            </Link>
          )}
          <Choice
            label="排序"
            all={query.trim() ? "最相關" : undefined}
            prefix="排序："
            highlightActive={false}
            value={sort ?? (query.trim() ? null : "stars")}
            onChange={(v) => set({ sort: v })}
            options={(Object.entries(sorts) as [Sort, string][]).map(([id, text]) => ({
              value: id,
              label: text,
            }))}
            className="h-10 bg-transparent px-2.5 font-medium hover:bg-muted"
          />
        </div>
      </div>

      {!list ? (
        failed ? (
          <div role="status" className="py-10 text-center text-muted-foreground">
            軟體資料載入失敗，請檢查網路。
            <Button variant="secondary" className="ml-3 h-11 rounded-xl px-5" onClick={retry}>
              再試一次
            </Button>
          </div>
        ) : (
          <div
            role="status"
            aria-label="正在載入軟體清單"
            className="-mx-3 grid gap-x-6 gap-y-2 py-2 md:grid-cols-2 xl:grid-cols-3"
          >
            {Array.from({ length: 9 }).map((_, i) => (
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
        )
      ) : list.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>沒有符合的軟體</EmptyTitle>
            <EmptyDescription>
              {suggestions.length > 0
                ? "放寬其中一個條件就能看到結果，或換個說法搜尋。"
                : "換個關鍵字再試試；知道有哪個開源軟體該收錄，也可以推薦給我們。"}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              {suggestions.map((s) => (
                <Button key={s.label} variant="secondary" className="h-11 rounded-xl px-4 font-bold" onClick={s.apply}>
                  {s.label}
                </Button>
              ))}
              <Button className="h-11 rounded-xl px-5 font-bold" onClick={clear}>
                看全部軟體
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      ) : (
        <AppGrid
          apps={list.slice(0, count)}
          note={
            sort === "recommended"
              ? (app) => [...new Set(app.sources.map((s) => sourceLabels[s.source]))].join("、")
              : sort === "added"
                ? (app) => `${formatDate(app.addedAt)} 收錄`
                : sort === "updated"
                  ? (app) => [app.version, formatDate(app.updatedAt)].filter(Boolean).join("，")
                  : undefined
          }
        />
      )}

      {found && (found.length > count || count > PAGE) && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {found.length > count && (
            <Button
              variant="secondary"
              className="h-11 rounded-xl px-6 text-[15px] font-bold"
              onClick={() => setMore({ key, count: count + PAGE })}
            >
              再顯示 {Math.min(PAGE, found.length - count)} 個（剩餘 {found.length - count} 個）
            </Button>
          )}
          {count > PAGE && (
            <Button
              variant="ghost"
              className="h-11 rounded-xl px-4 text-[15px]"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              <ArrowUpIcon aria-hidden className="size-4" />
              回到頂部
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Chosen({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Button
      variant="secondary"
      className="h-9 rounded-lg bg-muted px-3 text-[14px] font-medium text-foreground hover:bg-accent"
      onClick={onRemove}
      aria-label={`取消「${label}」`}
    >
      {label}
      <XIcon className="size-3.5 text-muted-foreground" />
    </Button>
  );
}
