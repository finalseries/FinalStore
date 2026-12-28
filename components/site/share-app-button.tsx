"use client";

import { useEffect, useState } from "react";
import { CheckIcon, Link2Icon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { recordRecentApp } from "@/lib/recent";

export function ShareAppButton({ appId, appName }: { appId: string; appName: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    recordRecentApp(appId);
  }, [appId]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <Button
      variant="secondary"
      className="h-11 rounded-full px-4 text-[15px] font-bold"
      aria-label={`複製 ${appName} 的頁面網址`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          toast.success(`已複製 ${appName} 的網址`);
        } catch {
          toast.error("無法自動複製網址，請直接複製瀏覽器網址列。");
        }
      }}
    >
      {copied ? (
        <CheckIcon aria-hidden className="size-4 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Link2Icon aria-hidden className="size-4" />
      )}
      <span>{copied ? "已複製" : "分享"}</span>
    </Button>
  );
}
