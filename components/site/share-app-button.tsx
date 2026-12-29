"use client";

import { useEffect, useState } from "react";
import { CheckIcon, Link2Icon } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/components/site/lang";
import { Button } from "@/components/ui/button";
import { recordRecentApp } from "@/lib/recent";

export function ShareAppButton({ appId, appName }: { appId: string; appName: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    recordRecentApp(appId);
  }, [appId]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      variant="secondary"
      className="h-11 rounded-full px-4 text-[15px] font-bold"
      aria-label={t(`Copy the link to ${appName}`, `複製 ${appName} 的頁面網址`)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          toast.success(t(`Copied the link to ${appName}`, `已複製 ${appName} 的網址`));
        } catch {
          toast.error(t("Could not copy the link. Please copy it from the address bar.", "無法自動複製網址，請直接複製瀏覽器網址列。"));
        }
      }}
    >
      {copied ? (
        <CheckIcon aria-hidden className="size-4 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Link2Icon aria-hidden className="size-4" />
      )}
      <span>{copied ? t("Copied", "已複製") : t("Share", "分享")}</span>
    </Button>
  );
}
