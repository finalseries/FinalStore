"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowLeftRightIcon, ArrowRightIcon, PlayCircleIcon, StarIcon, XIcon } from "lucide-react";

import type { ExploreDetails } from "@/components/pages/json";
import { AppIcon } from "@/components/site/app-icon";
import { Choice } from "@/components/site/choice";
import { FavoriteButton } from "@/components/site/favorite-button";
import { Link, useI18n } from "@/components/site/lang";
import { AppCover, InlineVideo, TerminalExample } from "@/components/site/media";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CATEGORY_IDS,
  PLATFORM_IDS,
  type AppSummary,
  type CategoryId,
  type PlatformId,
  type Product,
} from "@/lib/catalog/types";
import { useDevice } from "@/lib/device";
import { matching, startWalk, walkReducer, type Pool, type Saved, type Step } from "@/lib/explore";
import { toggleFavoriteWithToast } from "@/lib/favorites";
import { localePath } from "@/lib/i18n";
import { lazyJson } from "@/lib/lazy-json";
import { galleryItems } from "@/lib/media";
import { useIndex, type SearchIndex } from "@/lib/use-index";
import { cn } from "@/lib/utils";

const useDetails = lazyJson<ExploreDetails>("/explore.json");
type Details = ExploreDetails[string];
const SEEN = "finalstore:seen";
const WALK = "finalstore:explore";

/** Fills the screen at every size, so the buttons stay in the same place from one app to the next. */
const stage =
  "grid gap-x-8 max-lg:min-h-[calc(100svh-9.5rem)] max-lg:grid-rows-[auto_1fr_auto] lg:h-[calc(100dvh-12.5rem)] lg:max-h-[780px] lg:min-h-[500px] lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[minmax(0,1fr)_auto]";
const frame = "relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted lg:row-span-2 lg:aspect-auto";

/** True when there is more to look at than the cover. */
function showsSomething(d?: Details) {
  return Boolean(d && (d.screenshots.length > 0 || d.video || d.example));
}

function stored<T>(storage: "localStorage" | "sessionStorage", key: string): T | null {
  try {
    return JSON.parse(window[storage].getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

function store(storage: "localStorage" | "sessionStorage", key: string, value: unknown) {
  try {
    window[storage].setItem(key, JSON.stringify(value));
  } catch {
    // Without storage the page still works; it only forgets the walk afterwards.
  }
}

export function Explore(props: { categories: CategoryId[]; platforms: PlatformId[] }) {
  const { t } = useI18n();
  const { index, failed: indexFailed, retry: retryIndex } = useIndex();
  const { data: details, failed: detailsFailed, retry: retryDetails } = useDetails();

  if (index && details) return <Explorer index={index} details={details} {...props} />;
  return (
    <div className="page-x pt-4 pb-8 sm:pt-6">
      <div className="flex items-center gap-2.5">
        <h1 className="flex min-h-11 items-center text-[28px] leading-tight font-extrabold">{t("Explore", "探索")}</h1>
        <Skeleton className="h-11 w-28 rounded-xl" />
        <Skeleton className="h-11 w-28 rounded-xl" />
      </div>
      <div className={cn(stage, "mt-4")}>
        <div className={cn(frame, "grid place-items-center")} role="status">
          {indexFailed || detailsFailed ? (
            <div className="text-center">
              <p>{t("The apps could not load. Check your connection.", "軟體資料載入失敗，請檢查網路。")}</p>
              <Button
                className="mt-4 h-11 rounded-xl px-5 text-[15px]"
                onClick={() => {
                  retryIndex();
                  retryDetails();
                }}
              >
                {t("Try again", "再試一次")}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Skeleton className="size-28 rounded-[22%] sm:size-36" />
              <span className="text-[14px] text-muted-foreground">{t("Picking an app…", "正在挑選軟體…")}</span>
            </div>
          )}
        </div>
        <div className="hidden space-y-4 pt-2 lg:block">
          <Skeleton className="size-20 rounded-[22%]" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
}

/** Rendered only in the browser, after both files have loaded, so it can read storage and the address at once. */
function Explorer({
  index,
  details,
  categories,
  platforms,
}: {
  index: SearchIndex;
  details: ExploreDetails;
  categories: CategoryId[];
  platforms: PlatformId[];
}) {
  const { lang, t, L } = useI18n();
  const router = useRouter();
  const device = useDevice();
  const pool = useMemo<Pool>(
    () => ({ apps: index.apps, hasPicture: (id) => showsSomething(details[id]) }),
    [index, details],
  );
  const byId = useMemo(() => new Map(index.apps.map((app) => [app.id, app])), [index]);
  const [walk, setWalk] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const category = CATEGORY_IDS.find((id) => id === params.get("category")) ?? null;
    const platform = PLATFORM_IDS.find((id) => id === params.get("platform")) ?? null;
    const seen = stored<unknown>("localStorage", SEEN);
    const saved = stored<Saved>("sessionStorage", WALK);
    return startWalk(pool, {
      saved: saved && Array.isArray(saved.trail) && saved.filters ? saved : null,
      seen: Array.isArray(seen) ? seen : [],
      wanted: params.get("app"),
      filters: category || platform ? { category, platform } : undefined,
    });
  });
  const step = useCallback((s: Step) => setWalk((w) => walkReducer(pool, w, s)), [pool]);

  const { trail, at, filters, seen, direction } = walk;
  const app = byId.get(trail[at] ?? "");
  const upcoming = byId.get(trail[at + 1] ?? "");
  const total = matching(index.apps, filters);
  const left = total.filter((a) => !seen.has(a.id)).length;
  const hasFilters = Boolean(filters.category || filters.platform);

  const orderedPlatforms = useMemo(() => {
    if (!device || !platforms.includes(device)) return platforms;
    return [device, ...platforms.filter((p) => p !== device)];
  }, [platforms, device]);

  useEffect(() => store("localStorage", SEEN, [...seen]), [seen]);
  useEffect(() => store("sessionStorage", WALK, { trail, at, filters }), [trail, at, filters]);

  const id = app?.id;
  useEffect(() => {
    const query = [
      id && `app=${id}`,
      filters.category && `category=${filters.category}`,
      filters.platform && `platform=${filters.platform}`,
    ].filter(Boolean);
    window.history.replaceState(null, "", query.length > 0 ? `?${query.join("&")}` : window.location.pathname);
  }, [id, filters]);

  useEffect(() => {
    if (!upcoming) return;
    for (const src of [upcoming.icon, details[upcoming.id]?.screenshots[0]]) {
      if (!src) continue;
      const image = new Image();
      image.referrerPolicy = "no-referrer";
      image.src = src;
    }
  }, [upcoming, details]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [role=menu], [role=dialog]")) {
        return;
      }
      if (!e.shiftKey && e.key === "ArrowRight") {
        e.preventDefault();
        step({ type: "next" });
      } else if (!e.shiftKey && e.key === "ArrowLeft") {
        e.preventDefault();
        step({ type: "previous" });
      } else if (!e.shiftKey && e.key.toLowerCase() === "f" && app) {
        if (e.target instanceof Element && e.target.closest("button, a")) return;
        e.preventDefault();
        toggleFavoriteWithToast(app.id, app.name, t);
      } else if (!e.shiftKey && e.key === "Enter" && app) {
        if (e.target instanceof Element && e.target.closest("button, a")) return;
        e.preventDefault();
        router.push(localePath(lang, `/apps/${app.id}/`));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, app, router, lang, t]);

  const touch = useRef<{ x: number; y: number } | null>(null);
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const from = touch.current;
      touch.current = null;
      const to = e.changedTouches[0];
      if (!from || !to) return;
      const x = to.clientX - from.x;
      if (Math.abs(x) < 56 || Math.abs(x) < 1.6 * Math.abs(to.clientY - from.y)) return;
      step({ type: x < 0 ? "next" : "previous" });
    },
  };

  const enter = cn(
    "animate-in duration-300 ease-out fade-in motion-reduce:animate-none",
    direction === 1 ? "slide-in-from-right-10" : "slide-in-from-left-10",
  );
  const control = "h-13 rounded-2xl px-3 text-base font-bold";

  return (
    <div className="page-x overflow-x-clip pt-4 sm:pt-6 lg:pb-8">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <h1 className="mr-2 text-[28px] leading-tight font-extrabold">{t("Explore", "探索")}</h1>
        <Choice
          label={t("Platform", "平台")}
          all={t("All platforms", "所有平台")}
          value={filters.platform}
          options={orderedPlatforms.map((p) => ({
            value: p,
            label: L.platform[p],
            hint: p === device ? t("This device", "這台裝置") : undefined,
          }))}
          onChange={(platform) => step({ type: "filter", filters: { ...filters, platform } })}
        />
        <Choice
          label={t("Purpose", "用途")}
          all={t("All purposes", "所有用途")}
          value={filters.category}
          options={categories.map((c) => ({ value: c, label: L.category[c] }))}
          onChange={(category) => step({ type: "filter", filters: { ...filters, category } })}
        />
        {hasFilters && (
          <Button
            variant="ghost"
            className="h-10 rounded-xl px-3 text-[14px] text-muted-foreground"
            onClick={() => step({ type: "filter", filters: { category: null, platform: null } })}
          >
            <XIcon className="size-3.5" />
            {t("Reset", "重設")}
          </Button>
        )}
        {total.length > 0 && (
          <div className="ml-auto flex items-center gap-2.5">
            <span className="text-[14px] font-semibold text-muted-foreground tabular-nums">
              {t("Seen", "已探索")} {total.length - left} / {total.length}
            </span>
            <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-muted sm:block">
              <span
                className="block h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${Math.min(100, ((total.length - left) / total.length) * 100)}%` }}
              />
            </span>
          </div>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {app
          ? t(`${app.name}: ${app.tagline}`, `${app.name}：${app.tagline}`)
          : t("You have seen every app that matches", "符合條件的軟體都看過了")}
      </p>

      <div className={cn(stage, "mt-3.5")}>
        {app ? (
          <>
            <div className={frame} {...swipe}>
              <Picture key={`${at}:${app.id}`} app={app} details={details[app.id]} className={enter} />
            </div>
            <div className="min-h-0 pt-5 pb-6 lg:overflow-y-auto lg:pt-2" {...swipe}>
              <About
                key={`${at}:${app.id}`}
                app={app}
                summary={details[app.id]?.summary ?? ""}
                demo={details[app.id]?.demo}
                products={index.products}
                showIcon={pool.hasPicture(app.id)}
                className={enter}
              />
            </div>
          </>
        ) : (
          <div className={cn(frame, "grid place-items-center p-6 text-center lg:col-span-2 lg:row-span-1")} {...swipe}>
            <div>
              <p className="text-2xl font-extrabold">
                {total.length > 0
                  ? t(`You have seen all ${total.length}`, `這 ${total.length} 個都看過了`)
                  : t("No apps match", "沒有符合的軟體")}
              </p>
              <p className="mt-2 text-muted-foreground">
                {total.length > 0
                  ? t("Pick another purpose or platform, or start over.", "可以換個用途或平台，或從頭再看一次。")
                  : t("Pick another purpose or platform.", "請換個用途或平台。")}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                {total.length > 0 && (
                  <Button
                    variant="outline"
                    className="h-12 rounded-xl px-6 text-base font-bold"
                    onClick={() => step({ type: "restart" })}
                  >
                    {t("Start over", "再看一次")}
                  </Button>
                )}
                {hasFilters && (
                  <Button
                    variant="secondary"
                    className="h-12 rounded-xl px-6 text-base font-bold"
                    onClick={() => step({ type: "filter", filters: { category: null, platform: null } })}
                  >
                    {t("Reset filters", "重設篩選條件")}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        <div
          className={cn(
            "sticky bottom-0 z-10 -mx-[clamp(16px,4vw,40px)] grid grid-cols-[52px_52px_1fr_1fr] gap-2 border-t bg-background/90 px-[clamp(16px,4vw,40px)] pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md max-lg:row-start-3",
            "lg:static lg:mx-0 lg:grid-cols-2 lg:gap-3 lg:border-0 lg:bg-transparent lg:p-0 lg:pt-4 lg:backdrop-blur-none",
            !app && "lg:col-start-2",
          )}
        >
          {app && (
            <>
              <Link
                href={`/apps/${app.id}/`}
                className={cn(
                  buttonVariants({ variant: "secondary" }),
                  control,
                  "bg-primary-soft text-primary hover:bg-primary-soft/75 max-lg:order-3",
                )}
              >
                <span className="lg:hidden">{t("View", "查看")}</span>
                <span className="max-lg:hidden">{t("View and get", "查看與下載")}</span>
              </Link>
              <FavoriteButton
                id={app.id}
                name={app.name}
                className={cn(control, "max-lg:order-2 max-lg:px-0")}
                labelClassName="max-lg:sr-only"
              />
            </>
          )}
          <Button
            variant="secondary"
            className={cn(control, "max-lg:order-1 max-lg:px-0")}
            disabled={at === 0}
            onClick={() => step({ type: "previous" })}
          >
            <ArrowLeftIcon aria-hidden className="size-5" />
            <span className="max-lg:sr-only">{t("Previous", "上一個")}</span>
          </Button>
          <Button
            className={cn(control, "max-lg:order-4", !app && "max-lg:col-start-4")}
            disabled={!app}
            onClick={() => step({ type: "next" })}
          >
            {t("Next", "下一個")}
            <ArrowRightIcon aria-hidden className="size-5" />
          </Button>
          <p className="col-span-2 text-center text-[13px] text-muted-foreground max-lg:hidden">
            {t("Keys: ← → to move · F to save · Enter for details", "快捷鍵：← → 切換 · F 收藏 · Enter 看詳情")}
          </p>
        </div>
      </div>
    </div>
  );
}

function Picture({ app, details, className }: { app: AppSummary; details?: Details; className: string }) {
  const { t } = useI18n();
  const [broken, setBroken] = useState<string[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const usable = galleryItems(details?.screenshots ?? [], details?.video).filter(({ src }) => !broken.includes(src));
  const item = usable.find(({ src }) => src === chosen) ?? usable[0];
  const ready = Boolean(item && (item.kind === "video" || loaded === item.src));
  const fail = (src: string) => setBroken((b) => [...b, src]);

  if (!item && !details?.example) return <AppCover app={app} className={cn("absolute inset-0", className)} />;

  return (
    <div className={cn("absolute inset-0 flex flex-col p-3 sm:p-6", className)}>
      {app.icon && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={app.icon}
          alt=""
          referrerPolicy="no-referrer"
          className={cn(
            "pointer-events-none absolute inset-0 size-full scale-150 object-cover blur-3xl saturate-150 transition-opacity duration-500",
            ready || !item ? "opacity-18 dark:opacity-22" : "opacity-35",
          )}
        />
      )}
      {!item && details?.example && (
        // Scrolling long output sideways should not move on to the next app.
        <div className="relative grid min-h-0 flex-1 place-items-center" onTouchStart={(e) => e.stopPropagation()}>
          <TerminalExample example={details.example} className="max-h-full w-full max-w-2xl" />
        </div>
      )}
      {item && !ready && (
        <div className="absolute inset-0 grid place-items-center">
          <AppIcon app={app} eager className="relative size-32 shadow-xl sm:size-48" />
        </div>
      )}
      {item && (
        <div className="relative grid min-h-0 flex-1 place-items-center">
          {item.kind === "video" ? (
            <InlineVideo
              key={item.src}
              src={item.src}
              name={app.name}
              onError={() => fail(item.src)}
              className="max-h-[min(60svh,620px)] rounded-xl shadow-lg max-lg:max-h-[56vw]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={item.src}
              src={item.src}
              alt={t(`${app.name} screenshot`, `${app.name} 的畫面`)}
              referrerPolicy="no-referrer"
              draggable={false}
              onLoad={() => setLoaded(item.src)}
              onError={() => fail(item.src)}
              className={cn(
                "max-h-full min-h-0 max-w-full rounded-xl object-contain shadow-lg transition-opacity duration-200 motion-reduce:transition-none",
                ready ? "opacity-100" : "opacity-0",
              )}
            />
          )}
        </div>
      )}
      {usable.length > 1 && (
        <ul
          className="relative -mb-2 flex shrink-0 justify-center pt-1 sm:-mb-4 sm:pt-2"
          aria-label={t(`${app.name} screenshots`, `${app.name} 的畫面`)}
        >
          {usable.map(({ kind, src }, i) => (
            <li key={src}>
              <button
                type="button"
                aria-label={kind === "video" ? t("Video", "影片") : t(`Screenshot ${i + 1}`, `畫面 ${i + 1}`)}
                aria-pressed={src === item?.src}
                onClick={() => setChosen(src)}
                className="group grid size-9 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-foreground/30 transition-[width] group-hover:bg-foreground/55 group-aria-pressed:w-6 group-aria-pressed:bg-primary motion-reduce:transition-none" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function About({
  app,
  summary,
  demo,
  products,
  showIcon,
  className,
}: {
  app: AppSummary;
  summary: string;
  demo?: string;
  products: Product[];
  showIcon: boolean;
  className: string;
}) {
  const { t, L } = useI18n();
  const replaces = app.alternativeTo.flatMap((slug) => products.find((p) => p.slug === slug) ?? []);
  const sources = [...new Set(app.sources.map((s) => L.source[s.source]))];
  return (
    <div className={className}>
      <div className="flex items-center gap-4 lg:block">
        {showIcon && <AppIcon app={app} eager className="size-16 lg:mb-4 lg:size-20" />}
        <div>
          <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-[13px] font-bold text-muted-foreground">
            {L.category[app.category]}
          </span>
          <h2 className="mt-1 min-w-0 text-[26px] leading-tight font-extrabold break-words lg:text-[32px]">
            {app.name}
          </h2>
        </div>
      </div>
      <p className="mt-3 text-lg leading-normal font-bold">{app.tagline}</p>
      {replaces.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {replaces.map((p) => (
            <Link
              key={p.slug}
              href={`/alternatives/${p.slug}/`}
              className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-0.5 text-[13px] font-bold text-primary hover:bg-primary-soft/75"
            >
              <ArrowLeftRightIcon aria-hidden className="size-3" />
              {t("Replaces", "可取代")} {p.name}
            </Link>
          ))}
        </div>
      )}
      <p className="mt-3 text-base leading-[1.75]">{summary}</p>
      {demo && (
        <a
          href={demo}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-[15px] font-bold text-primary underline-offset-4 hover:underline"
        >
          <PlayCircleIcon aria-hidden className="size-4.5" />
          {t("Try it online", "線上試用")}
        </a>
      )}
      <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-2xl border border-border/60 bg-muted/35 p-3.5 text-[14.5px]">
        <dt className="text-muted-foreground">{t("Platforms", "平台")}</dt>
        <dd className="font-medium">{L.list(app.platforms.map((p) => L.platform[p]))}</dd>
        {sources.length > 0 && (
          <>
            <dt className="text-muted-foreground">{t("Picked by", "推薦來源")}</dt>
            <dd className="font-medium">{L.list(sources)}</dd>
          </>
        )}
        <dt className="text-muted-foreground">GitHub</dt>
        <dd className="inline-flex items-center gap-1 font-semibold tabular-nums">
          <StarIcon aria-hidden className="size-3.5 fill-amber-400 text-amber-500" />
          {L.stars(app.stars)}
        </dd>
      </dl>
    </div>
  );
}
