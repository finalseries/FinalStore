"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";

import { AppGrid } from "@/components/site/app-row";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
import { categoryLabels, formatDate, platformLabels, sourceLabels } from "@/lib/labels";
import { byRecommended } from "@/lib/recommended";
import { useIndex } from "@/lib/use-index";

const PAGE = 60;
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

  const found = useMemo(() => {
    if (!index) return null;
    let list = query.trim() ? searchApps(index.apps, index.products, query, index.tags) : index.apps;
    if (platform) list = list.filter((a) => a.platforms.includes(platform));
    if (category) list = list.filter((a) => a.category === category);
    if (source) list = list.filter((a) => a.sources.some((s) => s.source === source));
    if (tag) list = list.filter((a) => a.tags.includes(tag.id));
    if (language) list = list.filter((a) => a.language === language);
    // With a query and no chosen order, keep the search's own ranking.
    if (!sort && query.trim()) return list;
    return [...list].sort((a, b) => {
      if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
      if (sort === "added") return b.addedAt.localeCompare(a.addedAt) || b.stars - a.stars;
      if (sort === "recommended") return byRecommended(a, b);
      if (sort === "name") return a.name.localeCompare(b.name, "zh-TW");
      return b.stars - a.stars;
    });
  }, [index, query, platform, category, source, tag, language, sort]);

  // The plain list is already in the page, so it can show before the catalog arrives.
  const list = found ?? (filtered || (sort && sort !== "stars") ? null : top);
  const key = [query, platform, category, source, tag?.id, language, sort].join("|");
  const [more, setMore] = useState({ key, count: PAGE });
  const count = more.key === key ? more.count : PAGE;

  return (
    <div className="page-x py-5">
      <div className="grid gap-5">
        <InputGroup className="h-13 max-w-xl rounded-xl border-transparent bg-muted pl-1.5">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            id="app-query"
            type="search"
            aria-label="搜尋軟體"
            placeholder="名稱、用途，或想換掉的軟體"
            className="text-base!"
            value={query}
            onChange={(e) => set({ q: e.target.value })}
          />
        </InputGroup>
        <Filter
          label="平台"
          value={platform}
          onChange={(v) => set({ platform: v })}
          options={platforms.map((p) => [p, platformLabels[p]])}
        />
        <Filter
          label="用途"
          value={category}
          onChange={(v) => set({ category: v })}
          options={categories.map((c) => [c, categoryLabels[c]])}
        />
        <Filter
          label="推薦"
          value={source}
          onChange={(v) => set({ source: v })}
          options={sources.map((id) => [id, sourceLabels[id]])}
        />
        <Filter
          label="排序"
          value={sort ?? (query.trim() ? null : "stars")}
          onChange={(v) => set({ sort: v })}
          options={Object.entries(sorts)}
        />
      </div>

      <div className="mt-8 mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p aria-live="polite" className="text-xl font-extrabold">
            {found ? `${found.length} 個軟體` : list ? `${total} 個軟體` : "正在篩選"}
          </p>
          {tag && <Chosen label={tag.label} onRemove={() => set({ tag: null })} />}
          {language && <Chosen label={language} onRemove={() => set({ language: null })} />}
        </div>
        {filtered ? (
          <Button variant="ghost" className="h-11" onClick={clear}>
            <XIcon /> 清除條件
          </Button>
        ) : (
          <Link href="/tags/" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
            依標籤或程式語言找
          </Link>
        )}
      </div>

      {!list ? (
        <div role="status" className="py-10 text-center text-muted-foreground">
          {failed ? "軟體資料載入失敗，請檢查網路。" : "正在載入軟體清單"}
          {failed && (
            <Button variant="secondary" className="ml-3 h-11 rounded-full px-5" onClick={retry}>
              再試一次
            </Button>
          )}
        </div>
      ) : list.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>沒有符合的軟體</EmptyTitle>
            <EmptyDescription>
              少選一個條件，或換個說法再搜尋。知道有哪個軟體該收錄，也可以
              <Link href="/submit/">推薦給我們</Link>。
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button className="h-11 rounded-full px-5" onClick={clear}>
              看全部軟體
            </Button>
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
      {found && found.length > count && (
        <div className="mt-6 text-center">
          <Button
            variant="secondary"
            className="h-12 rounded-full px-7 text-base"
            onClick={() => setMore({ key, count: count + PAGE })}
          >
            再顯示 {Math.min(PAGE, found.length - count)} 個
          </Button>
        </div>
      )}
    </div>
  );
}

function Chosen({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Button className="h-10 rounded-full px-4 text-[15px]" onClick={onRemove} aria-label={`取消「${label}」`}>
      {label}
      <XIcon />
    </Button>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  options: (readonly [string, string])[];
}) {
  return (
    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-[3rem_minmax(0,1fr)]">
      <span className="pt-0 text-[15px] font-bold sm:pt-2">{label}</span>
      <ToggleGroup
        aria-label={label}
        value={value ? [value] : []}
        onValueChange={(v) => onChange((v[0] as string | undefined) ?? null)}
        className="-mx-[clamp(16px,4vw,40px)] w-auto flex-nowrap overflow-x-auto rounded-none px-[clamp(16px,4vw,40px)] py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0"
        spacing={1.5}
      >
        {options.map(([id, text]) => (
          <ToggleGroupItem
            key={id}
            value={id}
            className="h-10 rounded-full bg-muted px-4 text-[15px] font-medium hover:bg-accent hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {text}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
