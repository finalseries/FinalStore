"use client";

import { useState } from "react";

import type { CategoryId } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

const gradients = [
  "bg-linear-to-br from-blue-600 to-cyan-500",
  "bg-linear-to-br from-violet-600 to-fuchsia-500",
  "bg-linear-to-br from-emerald-600 to-teal-500",
  "bg-linear-to-br from-amber-500 to-orange-600",
  "bg-linear-to-br from-indigo-600 to-sky-500",
  "bg-linear-to-br from-rose-600 to-pink-500",
  "bg-linear-to-br from-teal-600 to-emerald-500",
  "bg-linear-to-br from-sky-600 to-blue-700",
  "bg-linear-to-br from-purple-600 to-indigo-600",
  "bg-linear-to-br from-orange-500 to-rose-500",
];

const categoryPalette: Partial<Record<CategoryId, string>> = {
  ai: "bg-linear-to-br from-violet-600 to-fuchsia-500",
  productivity: "bg-linear-to-br from-blue-600 to-cyan-500",
  notes: "bg-linear-to-br from-amber-500 to-orange-600",
  design: "bg-linear-to-br from-pink-600 to-rose-500",
  media: "bg-linear-to-br from-purple-600 to-indigo-600",
  download: "bg-linear-to-br from-sky-600 to-cyan-500",
  network: "bg-linear-to-br from-indigo-600 to-blue-500",
  security: "bg-linear-to-br from-emerald-600 to-teal-500",
  files: "bg-linear-to-br from-teal-600 to-cyan-600",
  system: "bg-linear-to-br from-slate-600 to-zinc-700",
  developer: "bg-linear-to-br from-blue-700 to-indigo-600",
  games: "bg-linear-to-br from-orange-500 to-rose-600",
};

export function AppIcon({
  app,
  className,
  eager = false,
}: {
  app: { id: string; name: string; icon: string | null; category?: CategoryId };
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);

  if (!app.icon || failed === app.icon) {
    const n = [...app.id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
    const tone = (app.category && categoryPalette[app.category]) ?? gradients[n % gradients.length];
    const glyph = [...app.name.trim()][0]?.toUpperCase() ?? "?";
    return (
      <span
        aria-hidden
        className={cn(
          "@container grid size-12 shrink-0 place-items-center rounded-[22%] font-extrabold text-white shadow-2xs ring-1 ring-white/25 ring-inset",
          tone,
          className,
        )}
      >
        <span className="text-[44cqw] leading-none drop-shadow-2xs">{glyph}</span>
      </span>
    );
  }

  return (
    // Icons come from many GitHub repositories and the site is a static export, so next/image adds nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={app.icon}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(app.icon)}
      className={cn(
        "size-12 shrink-0 rounded-[22%] bg-white p-0.5 object-contain ring-1 ring-black/8 dark:bg-zinc-100 dark:ring-white/15",
        className,
      )}
    />
  );
}
