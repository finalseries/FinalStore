"use client";

import { useState } from "react";
import { PlayIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { CopyButton } from "@/components/site/copy-button";
import { useI18n } from "@/components/site/lang";
import type { CategoryId } from "@/lib/catalog/types";
import { categoryIcons } from "@/lib/category-icons";
import { youtubeId, type Example } from "@/lib/media";
import { cn } from "@/lib/utils";

/** Stands in for a picture: the app's own icon and name on a soft wash of the icon's colours. */
export function AppCover({
  app,
  className,
  children,
}: {
  app: { id: string; name: string; icon: string | null; category: CategoryId };
  className?: string;
  children?: React.ReactNode;
}) {
  const Glyph = categoryIcons[app.category];
  return (
    <div className={cn("relative isolate grid place-items-center overflow-hidden bg-muted", className)}>
      {app.icon && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={app.icon}
          alt=""
          referrerPolicy="no-referrer"
          onError={(e) => e.currentTarget.remove()}
          className="pointer-events-none absolute inset-0 -z-10 size-full scale-150 object-cover opacity-25 blur-3xl dark:opacity-35 saturate-150"
        />
      )}
      <Glyph
        aria-hidden
        strokeWidth={1.25}
        className="pointer-events-none absolute -right-[4%] -bottom-[14%] -z-10 h-[85%] max-h-72 w-auto text-foreground opacity-[0.06]"
      />
      <div className="flex max-w-full flex-col items-center gap-4 p-6 text-center">
        <AppIcon app={app} eager className="size-24 shadow-xl sm:size-32" />
        <p className="max-w-full text-2xl leading-tight font-extrabold text-balance break-words sm:text-[34px]">{app.name}</p>
        {children}
      </div>
    </div>
  );
}

/** A command and its output, copied from the project's own documentation. */
export function TerminalExample({ example, className }: { example: Example; className?: string }) {
  const { t } = useI18n();
  return (
    <div
      className={cn(
        "flex max-w-full min-w-0 flex-col overflow-hidden rounded-2xl bg-[#14171f] text-left text-[#e6e9ef] shadow-lg ring-1 ring-black/10 dark:ring-white/12",
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-1.5 border-b border-white/8 py-1 pr-1.5 pl-4">
        <span aria-hidden className="size-2.5 rounded-full bg-white/20" />
        <span aria-hidden className="size-2.5 rounded-full bg-white/20" />
        <span aria-hidden className="size-2.5 rounded-full bg-white/20" />
        <span className="ml-2 text-[13px] font-medium text-white/60">{t("Command line", "指令列")}</span>
        <CopyButton
          value={example.command}
          label={t("Copy the command", "複製指令")}
          className="ml-auto size-9 text-white/70 hover:bg-white/10 hover:text-white"
        />
      </div>
      <pre className="min-h-0 overflow-auto p-4 font-mono text-[13.5px] leading-relaxed [scrollbar-width:thin] sm:p-5" tabIndex={0}>
        <code>
          <span aria-hidden className="text-emerald-400 select-none">
            ${" "}
          </span>
          <span className="font-semibold text-white">{example.command}</span>
          {example.output && <span className="text-white/70">{`\n${example.output}`}</span>}
        </code>
      </pre>
    </div>
  );
}

const play =
  "grid size-16 place-items-center rounded-full bg-black/65 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-xs transition-transform group-hover/play:scale-105 motion-reduce:transition-none";

export function PlayBadge() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
      <span className={play}>
        <PlayIcon className="ml-1 size-7 fill-current" />
      </span>
    </span>
  );
}

/** A still from the video. YouTube is only contacted for its thumbnail until someone presses play. */
export function VideoStill({ src, className, onError }: { src: string; className?: string; onError?: () => void }) {
  const id = youtubeId(src);
  return id ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={onError}
      className={cn("aspect-video object-cover", className)}
    />
  ) : (
    // The fragment asks for a frame just after the start, because many recordings open on a blank one.
    <video src={`${src}#t=1`} muted playsInline preload="metadata" onError={onError} className={className} />
  );
}

export function VideoPlayer({ src, title, className }: { src: string; title: string; className?: string }) {
  const id = youtubeId(src);
  return id ? (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className={cn("aspect-video w-full border-0", className)}
    />
  ) : (
    <video src={src} aria-label={title} controls autoPlay playsInline className={cn("max-w-full", className)} />
  );
}

/** Shows a still until pressed, then plays in the same place. */
export function InlineVideo({
  src,
  name,
  className,
  onError,
}: {
  src: string;
  name: string;
  className?: string;
  onError?: () => void;
}) {
  const { t } = useI18n();
  const [playing, setPlaying] = useState(false);
  const title = t(`${name} video`, `${name} 的影片`);
  if (playing) return <VideoPlayer src={src} title={title} className={className} />;
  return (
    <button
      type="button"
      aria-label={t(`Play video: ${name}`, `播放 ${name} 的影片`)}
      onClick={() => setPlaying(true)}
      className="group/play relative max-h-full max-w-full overflow-hidden rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      <VideoStill src={src} onError={onError} className={className} />
      <PlayBadge />
    </button>
  );
}
