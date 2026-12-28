"use client";

import { HeartIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toggleFavoriteWithToast, useFavorites } from "@/lib/favorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  id,
  name,
  compact = false,
  subtle = false,
  className,
  labelClassName,
}: {
  id: string;
  name: string;
  compact?: boolean;
  subtle?: boolean;
  className?: string;
  labelClassName?: string;
}) {
  const saved = useFavorites().includes(id);
  return (
    <Button
      variant={subtle ? "ghost" : "secondary"}
      aria-pressed={saved}
      aria-label={compact ? (saved ? `取消收藏 ${name}` : `收藏 ${name}`) : undefined}
      onClick={() => toggleFavoriteWithToast(id, name)}
      className={cn(
        "h-11 rounded-xl text-[15px] font-bold transition-colors",
        compact ? "size-11 rounded-full" : "px-4",
        saved && !subtle && "bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400",
        subtle && (saved ? "text-rose-500 hover:bg-rose-500/12 hover:text-rose-500" : "text-muted-foreground hover:text-foreground"),
        className,
      )}
    >
      <HeartIcon className={cn("size-5 transition-transform active:scale-90", saved && "fill-rose-500 text-rose-500")} />
      {!compact && <span className={labelClassName}>{saved ? "已收藏" : "收藏"}</span>}
    </Button>
  );
}
