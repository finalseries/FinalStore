"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

const tints = ["bg-blue-700", "bg-emerald-700", "bg-rose-700"];

export function AppIcon({
  app,
  className,
  eager = false,
}: {
  app: { id: string; name: string; icon: string | null };
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);

  if (!app.icon || failed === app.icon) {
    const n = [...app.id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
    return (
      <span
        aria-hidden
        className={cn(
          "@container grid size-12 shrink-0 place-items-center rounded-[22%] font-bold text-white",
          tints[n % tints.length],
          className,
        )}
      >
        <span className="text-[45cqw] leading-none">{[...app.name][0]?.toUpperCase()}</span>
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
        "size-12 shrink-0 rounded-[22%] bg-white object-contain ring-1 ring-black/10",
        className,
      )}
    />
  );
}
