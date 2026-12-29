"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, Maximize2Icon } from "lucide-react";

import { useI18n } from "@/components/site/lang";
import { AppCover, PlayBadge, TerminalExample, VideoPlayer, VideoStill } from "@/components/site/media";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { App } from "@/lib/catalog/types";
import { galleryItems } from "@/lib/media";
import { reportUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

type MediaApp = Pick<App, "id" | "name" | "icon" | "category" | "screenshots" | "video" | "example" | "homepage">;

/** Pictures and a video of the app. Without any, a command example or a cover takes their place. */
export function ScreenshotsGallery({ app }: { app: MediaApp }) {
  const { name } = app;
  const { lang, t } = useI18n();
  const [broken, setBroken] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const stripRef = useRef<HTMLUListElement>(null);

  const usable = galleryItems(app.screenshots, app.video).filter(({ src }) => !broken.includes(src));
  const current = usable[lightboxIndex ?? 0];
  const hasVideo = usable.some(({ kind }) => kind === "video");
  const open = lightboxIndex !== null && usable[lightboxIndex] !== undefined;
  const activeIdx = lightboxIndex ?? 0;

  const move = useCallback(
    (delta: 1 | -1) => {
      if (usable.length <= 1) return;
      setLightboxIndex((curr) => (curr === null ? 0 : (curr + delta + usable.length) % usable.length));
    },
    [usable.length],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        move(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        move(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, move]);

  const example = app.example && (
    <section aria-label={t("Command example", "指令範例")}>
      <TerminalExample example={app.example} />
    </section>
  );

  if (usable.length === 0) {
    if (example) return example;
    return (
      <AppCover app={app} className="min-h-72 rounded-2xl sm:min-h-88">
        <p className="text-[15px] text-muted-foreground">{t("No pictures of this app yet.", "還沒有這個軟體的畫面。")}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          {app.homepage && (
            <a
              href={app.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "secondary" }), "h-10 rounded-full bg-background px-4 text-[14px] font-bold hover:bg-background/75")}
            >
              {t("See it on its website", "到官網看看")}
            </a>
          )}
          <a
            href={reportUrl[lang]}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "ghost" }), "h-10 rounded-full px-4 text-[14px] font-bold hover:bg-background/60")}
          >
            {t("Send us one", "提供畫面")}
          </a>
        </div>
      </AppCover>
    );
  }

  const size =
    usable.length === 1 ? "max-h-[580px] w-auto max-w-full" : "h-64 w-auto max-w-[85vw] sm:h-[400px] lg:max-w-[740px]";

  const scrollStrip = (dir: 1 | -1) => {
    const el = stripRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.75), behavior: "smooth" });
  };

  const gallery = (
    <section aria-label={t(`${name} screenshots`, `${name} 的畫面`)} className="group/gallery relative">
      <h2 className="sr-only">{hasVideo ? t("Screenshots and video", "畫面與影片") : t("Screenshots", "畫面")}</h2>
      <ul ref={stripRef} className="flex snap-x gap-4 overflow-x-auto pb-3 [scrollbar-width:thin]">
        {usable.map(({ kind, src }, i) => (
          <li key={src} className={cn("relative", usable.length === 1 ? "min-w-0" : "shrink-0 snap-start")}>
            <button
              type="button"
              onClick={() => setLightboxIndex(i)}
              aria-label={
                kind === "video"
                  ? t(`Play video: ${name}`, `播放 ${name} 的影片`)
                  : t(
                      `Enlarge ${name} screenshot ${i + 1} of ${usable.length}`,
                      `放大檢視 ${name} 畫面 ${i + 1}（共 ${usable.length} 張）`,
                    )
              }
              className="group/shot group/play relative block cursor-zoom-in overflow-hidden rounded-2xl border border-border/70 bg-muted text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              {kind === "video" ? (
                <>
                  <VideoStill
                    src={src}
                    onError={() => setBroken((b) => [...b, src])}
                    className={cn(size, usable.length === 1 && "w-[720px]")}
                  />
                  <PlayBadge />
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src}
                  alt={t(`${name} screenshot ${i + 1}`, `${name} 畫面 ${i + 1}`)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setBroken((b) => [...b, src])}
                  className={cn(
                    "bg-muted object-contain transition-transform duration-300 group-hover/shot:scale-[1.01] motion-reduce:transition-none",
                    size,
                  )}
                />
              )}
              <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-background/85 px-2.5 py-1 text-xs font-bold text-foreground shadow-sm ring-1 ring-border/70 backdrop-blur-xs transition-opacity sm:opacity-80 sm:group-hover/shot:opacity-100">
                <Maximize2Icon aria-hidden className="size-3.5" />
                <span>
                  {usable.length > 1
                    ? `${i + 1} / ${usable.length}`
                    : kind === "video"
                      ? t("Video", "影片")
                      : t("Enlarge", "放大檢視")}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {usable.length > 1 && (
        <div className="pointer-events-none absolute inset-y-0 right-2 left-2 hidden items-center justify-between md:flex">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={t("Scroll screenshots left", "向左捲動截圖")}
            onClick={() => scrollStrip(-1)}
            className="pointer-events-auto size-10 rounded-full bg-background/90 opacity-0 shadow-md ring-1 ring-border backdrop-blur-xs transition-opacity group-hover/gallery:opacity-100 focus-visible:opacity-100"
          >
            <ChevronLeftIcon className="size-5" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={t("Scroll screenshots right", "向右捲動截圖")}
            onClick={() => scrollStrip(1)}
            className="pointer-events-auto size-10 rounded-full bg-background/90 opacity-0 shadow-md ring-1 ring-border backdrop-blur-xs transition-opacity group-hover/gallery:opacity-100 focus-visible:opacity-100"
          >
            <ChevronRightIcon className="size-5" />
          </Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && setLightboxIndex(null)}>
        <DialogContent className="max-w-[min(96vw,1200px)] gap-3 rounded-2xl bg-background/95 p-3 backdrop-blur-md sm:max-w-[min(94vw,1200px)] sm:p-5">
          <div className="flex items-center justify-between pr-9">
            <DialogTitle className="truncate text-base font-extrabold">
              {name} · {current?.kind === "video" ? t("Video", "影片") : t("Screenshot", "畫面")} {activeIdx + 1} / {usable.length}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {t("Use the arrow keys to switch and Esc to close.", "可按鍵盤左右方向鍵切換軟體截圖，按 Esc 關閉。")}
            </DialogDescription>
          </div>

          <div className="relative grid min-h-60 place-items-center overflow-hidden rounded-xl bg-muted/60 p-2">
            {open && current?.kind === "video" && (
              <VideoPlayer
                key={current.src}
                src={current.src}
                title={t(`${name} video`, `${name} 的影片`)}
                className="max-h-[76dvh] rounded-lg"
              />
            )}
            {current?.kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={current.src}
                src={current.src}
                alt={t(`${name} screenshot ${activeIdx + 1}, enlarged`, `${name} 放大畫面 ${activeIdx + 1}`)}
                referrerPolicy="no-referrer"
                className="max-h-[76dvh] w-auto max-w-full rounded-lg object-contain"
              />
            )}
            {usable.length > 1 && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label={t("Previous screenshot", "上一張截圖")}
                  onClick={() => move(-1)}
                  className="absolute top-1/2 left-2.5 size-10 -translate-y-1/2 rounded-full bg-background/90 shadow-md ring-1 ring-border"
                >
                  <ChevronLeftIcon className="size-5" />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label={t("Next screenshot", "下一張截圖")}
                  onClick={() => move(1)}
                  className="absolute top-1/2 right-2.5 size-10 -translate-y-1/2 rounded-full bg-background/90 shadow-md ring-1 ring-border"
                >
                  <ChevronRightIcon className="size-5" />
                </Button>
              </>
            )}
          </div>

          {usable.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {usable.map(({ src }, idx) => (
                <button
                  key={src}
                  type="button"
                  aria-label={t(`Show screenshot ${idx + 1}`, `切換到第 ${idx + 1} 張`)}
                  aria-pressed={idx === activeIdx}
                  onClick={() => setLightboxIndex(idx)}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    idx === activeIdx ? "w-6 bg-primary" : "w-2 bg-foreground/25 hover:bg-foreground/50",
                  )}
                />
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );

  return example ? (
    <div className="space-y-6">
      {gallery}
      {example}
    </div>
  ) : (
    gallery
  );
}
