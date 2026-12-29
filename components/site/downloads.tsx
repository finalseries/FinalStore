"use client";

import { useEffect, useState } from "react";
import { CheckIcon, DownloadIcon, ExternalLinkIcon, Link2Icon } from "lucide-react";
import { toast } from "sonner";

import { CopyButton } from "@/components/site/copy-button";
import { Explain } from "@/components/site/explain";
import { useI18n } from "@/components/site/lang";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Asset, PlatformId } from "@/lib/catalog/types";
import { useDevice, type DevicePlatform } from "@/lib/device";
import { describeAsset, resolveGetAction } from "@/lib/get-action";
import { plural } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ORDER: readonly DevicePlatform[] = ["windows", "macos", "linux", "android", "ios"];
const OPEN_FILES_EVENT = "finalstore:open-files";
const shortHash = (sha: string) => `${sha.slice(0, 6)}…${sha.slice(-6)}`;

function jumpToAllFiles(e: React.MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  window.dispatchEvent(new Event(OPEN_FILES_EVENT));
  const target = document.getElementById("all-files");
  target?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.history.replaceState(null, "", "#all-files");
}

/**
 * The single primary action at the top of an app page.
 * Renders a neutral action on the server, then adapts to the visitor's OS without contradictions.
 */
export function PrimaryGet({
  platforms,
  assets,
  homepage,
  repoUrl,
  version,
  appName,
  oldReleaseDate,
}: {
  platforms: PlatformId[];
  assets: Asset[];
  homepage: string | null;
  repoUrl: string;
  version: string | null;
  appName: string;
  oldReleaseDate?: string | null;
}) {
  const { lang, t, L } = useI18n();
  const device = useDevice();
  const [copied, setCopied] = useState(false);
  const action = resolveGetAction(lang, { platforms, assets, homepage, repoUrl, version }, device);
  const hasMultiplePlatforms = new Set(assets.map((a) => a.platform)).size > 1;

  const copyPageLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast.success(t(
          `Copied the link to ${appName}. Open it on a supported device.`,
          `已複製 ${appName} 網址，可傳到支援的裝置開啟`,
        ));
    } catch {
      toast.error(t("Could not copy the link. Please copy it from the address bar.", "無法自動複製網址，請手動複製瀏覽器網址列。"));
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {oldReleaseDate && (action.kind === "download" || action.kind === "choose-platform") && (
        <p className="rounded-xl border border-destructive/60 bg-destructive/8 px-3.5 py-2.5 text-[13px] leading-normal">
          <strong>
            {t(`The files on GitHub are from ${oldReleaseDate}.`, `GitHub 上的安裝檔發布於 ${oldReleaseDate}。`)}
          </strong>{" "}
          {t("Newer versions may be on the", "新版可能改在")}{" "}
          <a
            href={homepage ?? repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-primary underline underline-offset-4"
          >
            {homepage ? t("official website", "官方網站") : t("project page", "原專案")}
          </a>
          {t(".", " 提供。")}
        </p>
      )}

      {action.kind === "download" && (
        <>
          {device && (
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground/85">
              <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
              <span>{t(`You are on ${L.platform[device]}`, `已偵測你的系統：${L.platform[device]}`)}</span>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {action.files.map((file, i) => (
              <a
                key={file.url}
                href={file.url}
                className={cn(
                  buttonVariants({ variant: i === 0 ? "default" : "outline" }),
                  "h-auto min-h-13 flex-1 gap-2.5 rounded-xl px-5 py-2.5 text-left whitespace-normal",
                )}
              >
                <DownloadIcon aria-hidden className="size-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-base font-bold">
                    {action.files.length > 1
                      ? t(
                          `${action.label} (${L.arch(file.arch, file.platform) || "other"})`,
                          `${action.label}（${L.arch(file.arch, file.platform) || "通用／其他"}）`,
                        )
                      : action.label}
                  </span>
                </span>
              </a>
            ))}
          </div>
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
            <span>{action.note}</span>
            {hasMultiplePlatforms && (
              <a
                href="#all-files"
                onClick={jumpToAllFiles}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {t("Other systems and SHA256", "其他系統與 SHA256")}
              </a>
            )}
          </p>
        </>
      )}

      {action.kind === "choose-platform" && (
        <>
          <a
            href="#all-files"
            onClick={jumpToAllFiles}
            className={cn(buttonVariants(), "h-auto min-h-13 w-full gap-2.5 rounded-xl px-5 py-2.5 text-base font-bold")}
          >
            <DownloadIcon aria-hidden className="size-5 shrink-0" />
            <span>{action.label}</span>
          </a>
          <p className="text-[13px] text-muted-foreground">{action.note}</p>
        </>
      )}

      {action.kind === "external" && (
        <>
          <a
            href={action.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants(), "h-auto min-h-13 w-full gap-2 rounded-xl px-5 py-2.5 text-base font-bold")}
          >
            <span>{action.label}</span>
            <ExternalLinkIcon aria-hidden className="size-4.5 shrink-0" />
          </a>
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
            <span>{action.note}</span>
            {assets.length > 0 && (
              <a
                href="#all-files"
                onClick={jumpToAllFiles}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {t(`Files on GitHub (${assets.length})`, `查看 GitHub 檔案（${assets.length}）`)}
              </a>
            )}
          </p>
        </>
      )}

      {action.kind === "unsupported" && (
        <div className="rounded-xl bg-muted p-3.5">
          <p className="text-[15px] font-bold text-foreground">{action.supportedText}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              className="h-10 rounded-lg bg-background px-3.5 text-[14px] font-bold"
              onClick={copyPageLink}
            >
              {copied ? <CheckIcon aria-hidden className="size-4" /> : <Link2Icon aria-hidden className="size-4" />}
              {copied ? t("Link copied", "已複製網址") : t("Copy link for another device", "複製連結傳到其他裝置")}
            </Button>
            {assets.length > 0 ? (
              <a
                href="#all-files"
                onClick={jumpToAllFiles}
                className="px-2 text-[14px] font-medium text-primary underline-offset-4 hover:underline"
              >
                {t("Files for supported systems", "看支援系統的安裝檔")}
              </a>
            ) : (
              <a
                href={action.fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 text-[14px] font-medium text-primary underline-offset-4 hover:underline"
              >
                {action.hasHomepage ? t("Go to its website", "前往官網") : t("Go to GitHub", "前往 GitHub 專案頁")}
                <ExternalLinkIcon aria-hidden className="size-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Collapsible drawer containing all release files across every platform plus SHA256 digests. */
export function AllFiles({
  assets,
  supported,
  helpUrl,
}: {
  assets: Asset[];
  supported: PlatformId[];
  helpUrl: string;
}) {
  const { lang, t, L } = useI18n();
  const device = useDevice();
  const [picked, setPicked] = useState<DevicePlatform | null>(null);
  const [openValues, setOpenValues] = useState<unknown[]>([]);

  useEffect(() => {
    const expand = () => setOpenValues(["files"]);
    if (window.location.hash === "#all-files") expand();
    window.addEventListener(OPEN_FILES_EVENT, expand);
    return () => window.removeEventListener(OPEN_FILES_EVENT, expand);
  }, []);

  if (assets.length === 0) return null;

  const platforms = ORDER.filter((p) => assets.some((a) => a.platform === p));
  const elsewhere = ORDER.filter((p) => supported.includes(p) && !platforms.includes(p));
  const active = picked ?? (device && platforms.includes(device) ? device : platforms[0]);

  return (
    <Accordion value={openValues} onValueChange={setOpenValues} className="border-t">
      <AccordionItem value="files" id="all-files" className="scroll-mt-24 border-b">
        <AccordionTrigger className="min-h-14 items-center text-base font-bold">
          {t(
            `All downloads and SHA256 (${plural(assets.length, "file")})`,
            `所有系統安裝檔與 SHA256（${assets.length} 個檔案）`,
          )}
        </AccordionTrigger>
        <AccordionContent className="pt-1 pb-4">
          <Tabs value={active} onValueChange={(v) => setPicked(v as DevicePlatform)} className="gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="overflow-x-auto">
                <TabsList className="h-11!">
                  {platforms.map((p) => {
                    const isOwn = device === p;
                    return (
                      <TabsTrigger key={p} value={p} className="min-w-20 gap-1.5 px-3.5 text-[15px]">
                        {isOwn && <span aria-hidden className="size-2 shrink-0 rounded-full bg-emerald-500" />}
                        <span>{L.platform[p]}</span>
                        {isOwn && (
                          <span className="text-[13px] font-semibold text-muted-foreground max-sm:hidden">
                            {t("Your system", "你的系統")}
                          </span>
                        )}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>
              <span className="text-[13px] text-muted-foreground">
                <Explain
                  tip={t(
                    "SHA256 is a file's fingerprint. Compare it after downloading to make sure the file is complete and unchanged.",
                    "SHA256 是檔案的數位指紋。下載後可用系統指令比對，確認安裝檔完整且未被竄改。",
                  )}
                >
                  {t("What is SHA256?", "什麼是 SHA256？")}
                </Explain>
              </span>
            </div>

            {platforms.map((p) => {
              const files = assets.filter((a) => a.platform === p);
              return (
                <TabsContent key={p} value={p}>
                  <ul className="divide-y rounded-xl bg-muted px-4">
                    {files.map((a) => (
                      <li key={a.url} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                        <div className="min-w-0 flex-1 basis-56">
                          <a
                            href={a.url}
                            className="text-[15px] font-bold break-all text-primary no-underline! underline-offset-4 hover:underline!"
                          >
                            {a.name}
                          </a>
                          <p className="mt-0.5 mb-0! text-[13px] text-muted-foreground">{describeAsset(lang, a)}</p>
                        </div>
                        {a.sha256 ? (
                          <CopyButton
                            value={a.sha256}
                            text={`SHA256: ${shortHash(a.sha256)}`}
                            label={t(`Copy the full SHA256 of ${a.name}`, `複製 ${a.name} 的完整 SHA256`)}
                            toastMessage={t(`Copied the SHA256 of ${a.name}`, `已複製 ${a.name} 的 SHA256`)}
                            className="bg-background text-[13px] hover:bg-accent"
                          />
                        ) : (
                          <span className="text-[13px] text-muted-foreground">{t("No SHA256", "無 SHA256")}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </TabsContent>
              );
            })}
          </Tabs>

          {elsewhere.length > 0 && (
            <p className="mt-3 text-[14px] text-muted-foreground">
              {t(
                `The ${L.list(elsewhere.map((p) => L.platform[p]))} version is not among the GitHub files. See the`,
                `${L.list(elsewhere.map((p) => L.platform[p]))} 版不在 GitHub 發布檔裡，請看`,
              )}{" "}
              <a
                href={helpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-4"
              >
                {t("official install guide", "官方安裝說明")}
              </a>
              {t(".", "。")}
            </p>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
