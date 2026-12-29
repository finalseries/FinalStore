"use client";

import { useState } from "react";
import { CheckIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { FavoriteButton } from "@/components/site/favorite-button";
import { Link, useI18n } from "@/components/site/lang";
import { buttonVariants } from "@/components/ui/button";
import type { Asset, CategoryId, PlatformId, SourceId } from "@/lib/catalog/types";
import { useDevice } from "@/lib/device";
import { acquisitionLabel, worksOnDevice } from "@/lib/get-action";
import { cn } from "@/lib/utils";

export interface AlternativeCandidate {
  id: string;
  name: string;
  tagline: string;
  summary: string;
  icon: string | null;
  category: CategoryId;
  platforms: PlatformId[];
  files: Asset["platform"][];
  screenshot: string | null;
  stars: number;
  updatedAt: string;
  stale: boolean;
  sources: SourceId[];
  readyToUse: boolean;
}

function DeviceFitBadge({ platforms }: { platforms: PlatformId[] }) {
  const { t, L } = useI18n();
  const device = useDevice();
  if (!device || !worksOnDevice({ platforms }, device)) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/14 px-2 py-0.5 text-[13px] font-bold text-emerald-700 dark:text-emerald-400">
      <CheckIcon aria-hidden className="size-3.5" />
      {t(`Works on ${L.platform[device]}`, `${L.platform[device]} 可用`)}
    </span>
  );
}

function CandidateMeta({ app }: { app: AlternativeCandidate }) {
  const { lang, t, L } = useI18n();
  const how = acquisitionLabel(lang, app);
  const plats = L.list(app.platforms.map((p) => L.platform[p]));
  const rec = app.sources.length > 0 ? L.list(app.sources.map((s) => L.source[s])) : null;
  // One run of text, so a dot never ends up alone on its own line.
  const facts = [
    plats,
    rec && t(`Picked by ${rec}`, `${rec} 推薦`),
    L.stars(app.stars).replace(" ", "\u00a0"),
    app.stale && t(`Last updated ${L.date(app.updatedAt)}`, `上次更新：${L.date(app.updatedAt)}`),
  ].filter(Boolean);
  return (
    <p className="mt-2.5 text-[14px] leading-relaxed text-muted-foreground">
      <span className="font-bold text-foreground">{how}</span>
      {facts.map((fact) => `\u00a0\u00a0· ${fact}`)}
    </p>
  );
}

/** 1 candidate: spotlight card with full summary, optional screenshot, and direct CTA. */
function SingleSpotlight({ app }: { app: AlternativeCandidate }) {
  const { t } = useI18n();
  const [shotFailed, setShotFailed] = useState(false);
  return (
    <div className="page-x py-5">
      <div className="grid gap-6 rounded-2xl bg-muted p-6 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <div className="flex items-center gap-4">
            <AppIcon app={app} className="size-18 sm:size-20" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold sm:text-[26px]">
                  <Link href={`/apps/${app.id}/`} className="hover:text-primary">
                    {app.name}
                  </Link>
                </h2>
                <DeviceFitBadge platforms={app.platforms} />
              </div>
              <p className="mt-0.5 text-[16px] text-muted-foreground">{app.tagline}</p>
            </div>
          </div>

          <p className="mt-4 text-[17px] leading-[1.75]">{app.summary}</p>
          <CandidateMeta app={app} />

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Link
              href={`/apps/${app.id}/`}
              className={cn(buttonVariants(), "h-12 rounded-xl px-6 text-[15px] font-bold")}
            >
              {t("Details and download", "查看介紹與下載")}
            </Link>
            <FavoriteButton id={app.id} name={app.name} className="bg-background hover:bg-accent" />
          </div>
        </div>

        {app.screenshot && !shotFailed && (
          <Link href={`/apps/${app.id}/`} className="block overflow-hidden rounded-xl bg-background/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={app.screenshot}
              alt={t(`${app.name} screenshot`, `${app.name} 畫面`)}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setShotFailed(true)}
              className="max-h-80 w-full object-contain"
            />
          </Link>
        )}
      </div>
    </div>
  );
}

/** 2 candidates: side-by-side comparison cards. */
function PairComparison({ apps }: { apps: AlternativeCandidate[] }) {
  const { t } = useI18n();
  return (
    <div className="page-x py-5">
      <ul className="grid gap-5 md:grid-cols-2">
        {apps.map((app) => (
          <li key={app.id} className="flex flex-col justify-between rounded-2xl bg-muted p-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <Link href={`/apps/${app.id}/`} className="group flex items-center gap-4">
                  <AppIcon app={app} className="size-16" />
                  <div>
                    <span className="block text-xl font-bold transition-colors group-hover:text-primary sm:text-2xl">
                      {app.name}
                    </span>
                    <span className="mt-0.5 block text-[15px] text-muted-foreground">{app.tagline}</span>
                  </div>
                </Link>
                <FavoriteButton id={app.id} name={app.name} compact subtle />
              </div>

              <div className="mt-3">
                <DeviceFitBadge platforms={app.platforms} />
              </div>

              <p className="mt-3 text-[16px] leading-[1.75]">{app.summary}</p>
            </div>

            <div className="mt-5 pt-2">
              <CandidateMeta app={app} />
              <div className="mt-4">
                <Link
                  href={`/apps/${app.id}/`}
                  className={cn(buttonVariants(), "h-11 rounded-xl px-5 text-[15px] font-bold")}
                >
                  {t("Details and download", "查看與取得")}
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CandidateRow({ app }: { app: AlternativeCandidate }) {
  const [shotFailed, setShotFailed] = useState(false);
  return (
    <li className="group relative flex items-start gap-3 py-6">
      <Link
        href={`/apps/${app.id}/`}
        prefetch={false}
        className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-5 gap-y-2 rounded-xl pr-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:grid-cols-[auto_minmax(0,1fr)_auto]"
      >
        <AppIcon app={app} className="size-16 sm:size-18" />
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2.5">
            <span className="text-xl font-bold transition-colors group-hover:text-primary sm:text-[22px]">
              {app.name}
            </span>
            <DeviceFitBadge platforms={app.platforms} />
          </span>
          <span className="mt-1.5 block max-w-[66ch] text-[16px] leading-[1.7] text-foreground/90">
            {app.summary}
          </span>
          <CandidateMeta app={app} />
        </span>

        {app.screenshot && !shotFailed && (
          <span className="hidden h-28 w-46 shrink-0 overflow-hidden rounded-xl bg-muted lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={app.screenshot}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setShotFailed(true)}
              className="size-full object-cover object-top"
            />
          </span>
        )}
      </Link>
      <FavoriteButton id={app.id} name={app.name} compact subtle className="mt-1" />
    </li>
  );
}

export function AlternativeCandidates({ apps }: { apps: AlternativeCandidate[] }) {
  const { t, L } = useI18n();
  const device = useDevice();
  const [onlyMyDevice, setOnlyMyDevice] = useState(false);

  if (apps.length === 1) return <SingleSpotlight app={apps[0]} />;
  if (apps.length === 2) return <PairComparison apps={apps} />;

  const matchingDeviceCount = device ? apps.filter((a) => worksOnDevice(a, device)).length : 0;
  const showDeviceToggle = Boolean(device && matchingDeviceCount > 0 && matchingDeviceCount < apps.length);
  const visible = onlyMyDevice && device ? apps.filter((a) => worksOnDevice(a, device)) : apps;

  const ready = visible.filter((a) => a.readyToUse);
  const selfHosted = visible.filter((a) => !a.readyToUse);
  const hasBothGroups = ready.length > 0 && selfHosted.length > 0;

  return (
    <div className="page-x py-4">
      {showDeviceToggle && device && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={!onlyMyDevice}
            onClick={() => setOnlyMyDevice(false)}
            className={cn(
              "h-10 rounded-xl px-4 text-[15px] font-bold transition-colors",
              !onlyMyDevice ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-accent",
            )}
          >
            {t(`All (${apps.length})`, `全部（${apps.length}）`)}
          </button>
          <button
            type="button"
            aria-pressed={onlyMyDevice}
            onClick={() => setOnlyMyDevice(true)}
            className={cn(
              "h-10 rounded-xl px-4 text-[15px] font-bold transition-colors",
              onlyMyDevice ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-accent",
            )}
          >
            {t(
              `Works on ${L.platform[device]} (${matchingDeviceCount})`,
              `只看 ${L.platform[device]} 可用（${matchingDeviceCount}）`,
            )}
          </button>
        </div>
      )}

      {ready.length > 0 && (
        <section>
          {hasBothGroups && (
            <div className="mb-1 pt-2">
              <h2 className="text-xl font-extrabold">{t("Ready to use", "裝了或打開就能用")}</h2>
              <p className="text-[15px] text-muted-foreground">
                {t(
                  "Install these on your computer or phone, or open them in a browser.",
                  "可直接安裝在電腦、手機，或在瀏覽器開啟使用。",
                )}
              </p>
            </div>
          )}
          <ol className="divide-y">
            {ready.map((app) => (
              <CandidateRow key={app.id} app={app} />
            ))}
          </ol>
        </section>
      )}

      {selfHosted.length > 0 && (
        <section className={cn(ready.length > 0 && "mt-10")}>
          {hasBothGroups && (
            <div className="mb-1">
              <h2 className="text-xl font-extrabold">{t("Needs your own server or NAS", "要自己架在主機或 NAS 上")}</h2>
              <p className="text-[15px] text-muted-foreground">
                {t(
                  "You set these up yourself, usually with Docker. A good fit if you want to keep all data at home or inside your company.",
                  "需要自有伺服器或 Docker 環境，適合想把資料完全留在家裡或公司內部的人。",
                )}
              </p>
            </div>
          )}
          <ol className="divide-y">
            {selfHosted.map((app) => (
              <CandidateRow key={app.id} app={app} />
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
