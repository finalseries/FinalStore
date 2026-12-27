"use client";

import { useState, useSyncExternalStore } from "react";
import { DownloadIcon } from "lucide-react";

import { CopyButton } from "@/components/site/copy-button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Asset, PlatformId } from "@/lib/catalog/types";
import { archLabel, formatSize, platformLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

type Platform = Asset["platform"];
const order: Platform[] = ["windows", "macos", "linux", "android", "ios"];

function detect(): Platform | null {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/windows/i.test(ua)) return "windows";
  if (/mac os/i.test(ua)) return "macos";
  if (/linux|x11/i.test(ua)) return "linux";
  return null;
}

/** Which build most people on a platform need, best first. */
const archOrder: Record<Platform, Asset["arch"][]> = {
  windows: ["x64", "universal", "unknown", "x86", "arm64"],
  macos: ["universal", "arm64", "x64", "unknown", "x86"],
  linux: ["x64", "universal", "unknown", "arm64", "x86"],
  android: ["universal", "arm64", "unknown", "x64", "x86"],
  ios: ["universal", "arm64", "unknown", "x64", "x86"],
};
const archives = new Set(["zip", "7z", "gz", "xz", "zst", "bz2", "tgz", "tar.gz", "tar.xz", "tar.zst", "tar.bz2"]);

/** One main file, plus a second one only where the visitor has to choose, such as Apple silicon or Intel. */
function choose(files: Asset[], platform: Platform): Asset[] {
  const rank = (a: Asset) => (archives.has(a.format) ? 10 : 0) + archOrder[platform].indexOf(a.arch);
  const best = files.filter((a) => a.recommended).sort((a, b) => rank(a) - rank(b));
  const [first, second] = best.length > 0 ? best : files;
  if (!first) return [];
  const needsChoice = platform === "macos" && first.arch === "arm64" && second?.arch === "x64";
  return needsChoice ? [first, second] : [first];
}

const never = () => () => {};

const describe = (a: Asset) =>
  [archLabel(a.arch, a.platform), `.${a.format}`, formatSize(a.size)].filter(Boolean).join("，");

export function Downloads({
  assets,
  supported,
  helpUrl,
}: {
  assets: Asset[];
  supported: PlatformId[];
  helpUrl: string;
}) {
  const own = useSyncExternalStore(never, detect, () => null);
  const [picked, setPicked] = useState<Platform | null>(null);

  const platforms = order.filter((p) => assets.some((a) => a.platform === p));
  const elsewhere = order.filter((p) => supported.includes(p) && !platforms.includes(p));
  const active = picked ?? (own && platforms.includes(own) ? own : platforms[0]);

  return (
    <Tabs value={active} onValueChange={(v) => setPicked(v as Platform)} className="gap-4">
      <div className="overflow-x-auto">
        <TabsList className="h-12!">
          {platforms.map((p) => (
            <TabsTrigger key={p} value={p} className="min-w-20 px-4 text-[15px]">
              {platformLabels[p]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {own && !supported.includes(own) && (
        <p className="text-[15px] text-muted-foreground">這個軟體沒有 {platformLabels[own]} 版。</p>
      )}
      {platforms.map((p) => {
        const files = assets.filter((a) => a.platform === p);
        const main = choose(files, p);
        return (
          <TabsContent key={p} value={p} className="text-base">
            <ul className="flex flex-wrap gap-3">
              {main.map((a, i) => (
                <li key={a.url} className="min-w-0">
                  <a
                    href={a.url}
                    className={cn(
                      buttonVariants({ variant: i === 0 ? "default" : "outline" }),
                      "h-auto min-h-14 max-w-full gap-3 rounded-xl px-5 py-2 text-left whitespace-normal",
                    )}
                  >
                    <DownloadIcon aria-hidden className="size-5" />
                    <span className="min-w-0">
                      <span className="block text-base font-bold">下載 {platformLabels[p]} 版</span>
                      <span className="block text-[13px] opacity-85">{describe(a)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <Accordion className="mt-4">
              <AccordionItem value="files">
                <AccordionTrigger className="min-h-11 items-center text-[15px]">
                  其他版本與 SHA256（{files.length} 個檔案）
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="divide-y">
                    {files.map((a) => (
                      <li key={a.url} className="flex items-center gap-2 py-2.5">
                        <div className="min-w-0 flex-1">
                          <a
                            href={a.url}
                            className="font-medium break-all text-primary no-underline! underline-offset-4 hover:underline!"
                          >
                            {a.name}
                          </a>
                          <p className="mb-0! text-[13px] text-muted-foreground">{describe(a)}</p>
                          <p className="mb-0! font-mono text-xs break-all text-muted-foreground">
                            {a.sha256 ?? "GitHub 沒有提供這個檔案的 SHA256"}
                          </p>
                        </div>
                        {a.sha256 && <CopyButton value={a.sha256} label={`複製 ${a.name} 的 SHA256`} />}
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </TabsContent>
        );
      })}
      {elsewhere.length > 0 && (
        <p className="text-[15px] text-muted-foreground">
          {elsewhere.map((p) => platformLabels[p]).join("、")} 版不在 GitHub 的檔案裡，
          <a
            href={helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-4"
          >
            請看官方的安裝方式
          </a>
          。
        </p>
      )}
    </Tabs>
  );
}
