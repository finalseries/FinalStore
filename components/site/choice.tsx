"use client";

import { ChevronDownIcon } from "lucide-react";

import { useI18n } from "@/components/site/lang";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  hint?: string;
}

export function Choice<T extends string>({
  label,
  all,
  value,
  options,
  onChange,
  prefix,
  highlightActive = true,
  className,
}: {
  label: string;
  /** Omit when one of `options` already serves as the default (e.g. sort order). */
  all?: string;
  value: T | null;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T | null) => void;
  prefix?: string;
  highlightActive?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const chosen = options.find((o) => o.value === value);
  const rawLabel = chosen?.label ?? all ?? options[0]?.label ?? label;
  const buttonText = prefix ? `${prefix}${rawLabel}` : rawLabel;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="secondary"
            aria-label={t(`${label}: ${rawLabel}`, `${label}：${rawLabel}`)}
            className={cn(
              "h-11 shrink-0 rounded-xl pr-3 pl-3.5 text-[15px] font-bold",
              highlightActive && value ? "bg-primary-soft text-primary hover:bg-primary-soft/80" : "bg-muted hover:bg-accent",
              className,
            )}
          />
        }
      >
        <span className="truncate">{buttonText}</span>
        <ChevronDownIcon aria-hidden className="size-4 opacity-75" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-96 w-auto min-w-52 overflow-y-auto">
        <DropdownMenuRadioGroup value={value ?? ""} onValueChange={(v) => onChange((v as T) || null)}>
          {all !== undefined && (
            <DropdownMenuRadioItem value="" closeOnClick className="min-h-10 pl-3 text-[15px] font-medium">
              {all}
            </DropdownMenuRadioItem>
          )}
          {options.map((opt) => (
            <DropdownMenuRadioItem
              key={opt.value}
              value={opt.value}
              closeOnClick
              className={cn(
                "min-h-10 justify-between gap-4 pl-3 text-[15px]",
                opt.count === 0 && value !== opt.value && "opacity-45",
              )}
            >
              <span className="flex items-center gap-1.5">
                <span>{opt.label}</span>
                {opt.hint && <span className="text-[13px] text-primary">{opt.hint}</span>}
              </span>
              {opt.count !== undefined && (
                <span className="text-[13px] text-muted-foreground tabular-nums">{opt.count}</span>
              )}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
