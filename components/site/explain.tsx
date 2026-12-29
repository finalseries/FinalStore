"use client";

import { CircleHelpIcon } from "lucide-react";

import { useI18n } from "@/components/site/lang";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { I18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function licenseExplanation(license: string, t: I18n["t"]): string | null {
  const upper = license.toUpperCase();
  if (upper.includes("AGPL")) {
    return t(
      "Free to use at home and at work. If you change the code and run it as a public service, you must publish your changes.",
      "開源授權（AGPL）：個人與商業安裝皆免費；若修改程式碼並架設為公開網路服務，須公開修改後的原始碼。",
    );
  }
  if (upper.includes("LGPL") || upper.includes("MPL")) {
    return t(
      "Free to use at home and at work. If you share a version with changes to its own code, you must publish those changes.",
      "弱著佐權開源授權：免費下載與商用；僅在修改該開源元件本身時，才需要公開修改處。",
    );
  }
  if (upper.includes("GPL")) {
    return t(
      "Free to use at home and at work. If you share a changed version, it must keep the same license.",
      "開源授權（GPL）：個人與公司使用皆免費；若修改後重新散佈軟體，衍生版本也須維持相同開源授權。",
    );
  }
  if (upper.includes("APACHE")) {
    return t(
      "Free to use, change and share, also commercially. It includes a patent grant from the authors.",
      "寬鬆開源授權（Apache）：可免費個人與商業使用、修改與散佈，並附帶明確的專利授權保障。",
    );
  }
  if (upper === "MIT" || upper.includes("BSD") || upper === "ISC" || upper === "ZLIB") {
    return t(
      "Free to use, change and share, also commercially. Copies must keep the authors' copyright notice.",
      "寬鬆開源授權：免費下載、個人與商業使用皆無限制，只需保留原作者版權聲明。",
    );
  }
  if (upper.includes("UNLICENSE") || upper.includes("CC0") || upper.includes("WTFPL")) {
    return t(
      "The authors gave up nearly all their rights, so you can use it freely.",
      "近似公眾領域授權：作者放棄絕大多數著作權限制，可自由免費使用。",
    );
  }
  return null;
}

export function Explain({
  children,
  tip,
  className,
}: {
  children: React.ReactNode;
  tip: string;
  className?: string;
}) {
  return (
    <TooltipProvider delay={150}>
      <Tooltip>
        <TooltipTrigger
          className={cn(
            "inline-flex cursor-help items-center gap-1 underline decoration-muted-foreground/50 decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <span>{children}</span>
          <CircleHelpIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        </TooltipTrigger>
        <TooltipContent className="max-w-72 text-[13px] leading-relaxed">{tip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function LicenseText({ license }: { license: string }) {
  const tip = licenseExplanation(license, useI18n().t);
  if (!tip) return <span>{license}</span>;
  return <Explain tip={tip}>{license}</Explain>;
}
