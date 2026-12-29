"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/components/site/lang";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CopyButton({
  value,
  label,
  text,
  toastMessage,
  className,
}: {
  value: string;
  label: string;
  text?: string;
  toastMessage?: string;
  className?: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      variant="ghost"
      size={text ? "sm" : "icon"}
      className={cn(text ? "h-8 gap-1.5 rounded-lg px-2.5 font-mono text-xs" : "size-10", className)}
      aria-label={copied ? t("Copied", "已複製") : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success(toastMessage ?? t("Copied to the clipboard", "已複製到剪貼簿"));
        } catch {
          toast.error(t("Your browser blocked copying. Please select the text instead.", "瀏覽器不允許複製，請手動選取文字。"));
        }
      }}
    >
      {text && <span>{text}</span>}
      {copied ? (
        <CheckIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <CopyIcon className="size-3.5" />
      )}
    </Button>
  );
}
