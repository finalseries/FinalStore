"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SearchIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { searchApps } from "@/lib/catalog/search";
import type { AppSummary, Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface Index {
  apps: AppSummary[];
  products: Product[];
}

const OpenSearch = createContext<() => void>(() => {});

const fold = (s: string) => s.toLowerCase().replace(/\s+/g, "");

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Index | null>(null);
  const [failed, setFailed] = useState(false);

  const show = useCallback(() => {
    setOpen(true);
    if (index) return;
    setFailed(false);
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/search-index.json`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<Index>;
      })
      .then(setIndex)
      .catch(() => setFailed(true));
  }, [index]);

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
  const { apps, products } = useMemo(() => {
    if (!index) return { apps: [], products: [] };
    if (!q) return { apps: index.apps.slice(0, 5), products: index.products.slice(0, 5) };
    const f = fold(q);
    return {
      apps: searchApps(index.apps, index.products, q).slice(0, 8),
      products: index.products.filter((p) => [p.name, ...p.aliases].some((n) => fold(n).includes(f))).slice(0, 4),
    };
  }, [index, q]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <OpenSearch.Provider value={show}>
      {children}
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="搜尋軟體"
        description="輸入軟體名稱、用途，或你想換掉的軟體"
        className="top-[12%] sm:max-w-xl"
      >
        <Command shouldFilter={false} loop>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="例如 Notion、相簿、螢幕錄影"
            className="text-base"
          />
          <CommandList className="max-h-[min(60dvh,480px)]">
            {!index && (
              <p className="px-3 py-8 text-center text-muted-foreground" role="status">
                {failed ? "搜尋資料載入失敗，請檢查網路後再開一次。" : "正在載入軟體清單"}
              </p>
            )}
            {index && q && apps.length === 0 && products.length === 0 && (
              <p className="px-3 py-8 text-center text-muted-foreground" role="status">
                找不到「{q}」。試試用途，例如「筆記」或「備份」。
              </p>
            )}
            {products.length > 0 && (
              <CommandGroup heading="換掉這個軟體">
                {products.map((p) => (
                  <CommandItem
                    key={p.slug}
                    value={`product:${p.slug}`}
                    onSelect={() => go(`/alternatives/${p.slug}/`)}
                    className="min-h-11"
                  >
                    <span className="font-bold">{p.name}</span>
                    <span className="truncate text-muted-foreground">
                      {p.kind}，{p.appIds.length} 個替代品
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {apps.length > 0 && (
              <CommandGroup heading="開源軟體">
                {apps.map((app) => (
                  <CommandItem
                    key={app.id}
                    value={`app:${app.id}`}
                    onSelect={() => go(`/apps/${app.id}/`)}
                    className="min-h-12"
                  >
                    <AppIcon app={app} className="size-8" />
                    <span className="shrink-0 font-bold">{app.name}</span>
                    <span className="truncate text-muted-foreground">{app.tagline}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {index && q && apps.length > 0 && (
              <CommandGroup>
                <CommandItem
                  value="all"
                  onSelect={() => go(`/apps/?q=${encodeURIComponent(q)}`)}
                  className="min-h-11 font-medium text-primary"
                >
                  看「{q}」的所有結果
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </OpenSearch.Provider>
  );
}

/** Looks like a search field and opens the dialog. */
export function SearchButton({ className, compact = false }: { className?: string; compact?: boolean }) {
  const open = useContext(OpenSearch);
  return (
    <button
      type="button"
      onClick={open}
      aria-label={compact ? "搜尋軟體" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-xl bg-muted text-left text-muted-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring",
        compact ? "size-11 justify-center bg-transparent text-foreground" : "min-h-13 px-4 text-base",
        className,
      )}
    >
      <SearchIcon aria-hidden className="size-5 shrink-0" />
      {!compact && (
        <>
          <span className="flex-1 truncate">搜尋軟體，或你想換掉的軟體</span>
          <kbd className="hidden rounded-md bg-background px-1.5 py-0.5 font-sans text-xs sm:block">Ctrl K</kbd>
        </>
      )}
    </button>
  );
}
