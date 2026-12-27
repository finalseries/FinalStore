"use client";

import { HeartIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  id,
  name,
  compact = false,
  className,
  labelClassName,
}: {
  id: string;
  name: string;
  compact?: boolean;
  className?: string;
  labelClassName?: string;
}) {
  const saved = useFavorites().includes(id);
  return (
    <Button
      variant="secondary"
      aria-pressed={saved}
      aria-label={compact ? `收藏 ${name}` : undefined}
      onClick={() => toggleFavorite(id)}
      className={cn("h-11 rounded-full text-[15px] font-bold", compact ? "size-11" : "px-5", className)}
    >
      <HeartIcon className={cn("size-5", saved && "fill-rose-500 text-rose-500")} />
      {!compact && <span className={labelClassName}>{saved ? "已收藏" : "收藏"}</span>}
    </Button>
  );
}
