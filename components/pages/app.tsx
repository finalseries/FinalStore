import { notFound } from "next/navigation";
import {
  ArrowLeftRightIcon,
  AwardIcon,
  CalendarIcon,
  Code2Icon,
  ExternalLinkIcon,
  GlobeIcon,
  MonitorSmartphoneIcon,
  PlayCircleIcon,
  ScaleIcon,
  StarIcon,
  TagIcon,
} from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { AppGrid } from "@/components/site/app-row";
import { AllFiles, PrimaryGet } from "@/components/site/downloads";
import { LicenseText } from "@/components/site/explain";
import { FavoriteButton } from "@/components/site/favorite-button";
import { Link } from "@/components/site/lang";
import { ScreenshotsGallery } from "@/components/site/screenshots-gallery";
import { Section } from "@/components/site/section";
import { ShareAppButton } from "@/components/site/share-app-button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { buttonVariants } from "@/components/ui/button";
import { getAllApps, getApp, getCatalogDate, getProduct, getRelated, getTags } from "@/lib/catalog";
import type { Lang } from "@/lib/catalog/types";
import { i18n, localePath, pageMetadata } from "@/lib/i18n";
import { reportUrl, site } from "@/lib/site";
import { cn } from "@/lib/utils";

export const appParams = () =>
  getAllApps("en").map((app) => {
    const [owner, repo] = app.id.split("/");
    return { owner, repo };
  });

export function appMetadata(lang: Lang, owner: string, repo: string) {
  const { t } = i18n(lang);
  const app = getApp(lang, owner, repo);
  if (!app) return {};
  return pageMetadata(lang, `/apps/${app.id}/`, {
    title: t(`${app.name}: ${app.tagline}`, `${app.name}：${app.tagline}`),
    description: app.summary,
  });
}

export function AppPage({ lang, owner, repo }: { lang: Lang; owner: string; repo: string }) {
  const { t, L } = i18n(lang);
  const app = getApp(lang, owner, repo);
  if (!app) notFound();

  const products = app.alternativeTo.flatMap((slug) => getProduct(lang, slug) ?? []);
  const related = getRelated(lang, app, 6);
  const twoYears = 2 * 365 * 24 * 60 * 60 * 1000;
  const oldRelease =
    app.release && Date.parse(getCatalogDate()) - Date.parse(app.release.publishedAt) > twoYears ? app.release : null;
  const tags = getTags(lang).filter((tag) => app.tags.includes(tag.id));
  const facts: [React.ReactNode, string, React.ReactNode][] = [
    [<TagIcon key="v" aria-hidden className="size-4" />, t("Version", "版本"), app.version ?? t("Not stated", "未標示版本")],
    [
      <CalendarIcon key="d" aria-hidden className="size-4" />,
      app.release ? t("Released", "發布日期") : t("Last updated", "最近更新"),
      L.date(app.updatedAt),
    ],
    [
      <MonitorSmartphoneIcon key="p" aria-hidden className="size-4" />,
      t("Platforms", "支援平台"),
      L.list(app.platforms.map((p) => L.platform[p])),
    ],
    [<ScaleIcon key="l" aria-hidden className="size-4" />, t("License", "開源授權"), <LicenseText key="lic" license={app.license} />],
    [
      <StarIcon key="s" aria-hidden className="size-4 fill-amber-400 text-amber-500" />,
      t("GitHub stars", "GitHub 星數"),
      <span key="stars" className="tabular-nums">
        {L.count(app.stars)}
      </span>,
    ],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.summary,
    applicationCategory: L.category[app.category],
    operatingSystem: app.platforms.map((p) => L.platform[p]).join(", "),
    softwareVersion: app.version ?? undefined,
    license: app.license,
    url: site.url + localePath(lang, `/apps/${app.id}/`),
    sameAs: [app.repoUrl, app.homepage].filter(Boolean),
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="page-x pt-5 sm:pt-8">
        <Breadcrumb>
          <BreadcrumbList className="text-[14px]">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/apps/" />}>{t("All apps", "全部軟體")}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={`/apps/?category=${app.category}`} />}>
                {L.category[app.category]}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold">{app.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="page-x grid gap-x-12 gap-y-6 pt-4 pb-4 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_336px] lg:items-start">
        <div className="flex items-start gap-5 sm:items-center sm:gap-7">
          <AppIcon app={app} eager className="size-20 sm:size-28" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[28px] leading-tight font-extrabold break-words sm:text-[42px]">{app.name}</h1>
            <p className="mt-1.5 text-[17px] leading-normal text-muted-foreground sm:text-xl">{app.tagline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {products.map((p) => (
                <Link
                  key={p.slug}
                  href={`/alternatives/${p.slug}/`}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-primary-soft px-3.5 py-1 text-[14px] font-bold text-primary transition-colors hover:bg-primary-soft/75"
                >
                  <ArrowLeftRightIcon aria-hidden className="size-3.5" />
                  {t("Replaces", "可取代")} {p.name}
                </Link>
              ))}
              {app.homepage && (
                <a
                  href={app.homepage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 rounded-full px-3 text-[13.5px] font-bold")}
                >
                  <GlobeIcon aria-hidden className="size-3.5" />
                  {t("Website", "官網")}
                </a>
              )}
              <a
                href={app.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 rounded-full px-3 text-[13.5px] font-bold")}
              >
                <Code2Icon aria-hidden className="size-3.5" />
                GitHub
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <PrimaryGet
            platforms={app.platforms}
            assets={app.assets}
            homepage={app.homepage}
            repoUrl={app.repoUrl}
            version={app.version}
            appName={app.name}
            oldReleaseDate={oldRelease ? L.date(oldRelease.publishedAt) : null}
          />
          {app.demo && (
            <a
              href={app.demo}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-2xl text-base font-bold")}
            >
              <PlayCircleIcon aria-hidden className="size-5" />
              {t("Try it online", "線上試用")}
            </a>
          )}
          <div className="flex items-center gap-2">
            <FavoriteButton id={app.id} name={app.name} className="flex-1" />
            <ShareAppButton appId={app.id} appName={app.name} />
          </div>
        </div>
      </div>

      <div className="page-x grid gap-x-12 gap-y-10 py-6 lg:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0 space-y-9">
          <section aria-label={t("About this app", "軟體介紹")}>
            <p className="max-w-[66ch] text-[17px] leading-[1.8]">{app.summary}</p>
            {(tags.length > 0 || app.language) && (
              <ul aria-label={t("Tags", "標籤")} className="mt-4 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <li key={tag.id}>
                    <TagLink href={`/apps/?tag=${tag.id}`}>{tag.label}</TagLink>
                  </li>
                ))}
                {app.language && (
                  <li>
                    <TagLink href={`/apps/?language=${encodeURIComponent(app.language)}`}>{app.language}</TagLink>
                  </li>
                )}
              </ul>
            )}
          </section>

          <ScreenshotsGallery
            app={{
              id: app.id,
              name: app.name,
              icon: app.icon,
              category: app.category,
              screenshots: app.screenshots,
              video: app.video,
              example: app.example,
              homepage: app.homepage,
            }}
          />

          {(app.assets.length > 0 || app.history.length > 1) && (
            <section aria-label={t("Files and version history", "檔案與版本紀錄")}>
              <AllFiles assets={app.assets} supported={app.platforms} helpUrl={app.homepage ?? app.repoUrl} />
              {app.history.length > 1 && (
                <Accordion className={app.assets.length === 0 ? "border-y" : "border-b"}>
                  <AccordionItem value="history">
                    <AccordionTrigger className="min-h-14 items-center text-base font-bold">
                      {t(`Version history (latest ${app.history.length})`, `歷史版本（最近 ${app.history.length} 版）`)}
                    </AccordionTrigger>
                    <AccordionContent>
                      <ul className="divide-y">
                        {app.history.map((h) => (
                          <li key={h.tag} className="flex flex-wrap items-center gap-x-4">
                            <External href={h.url}>{h.tag}</External>
                            {h.prerelease && (
                              <span className="text-[14px] text-muted-foreground">{t("Pre-release", "預先發布版")}</span>
                            )}
                            <span className="ml-auto text-[14px] text-muted-foreground tabular-nums">
                              {L.date(h.publishedAt)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              )}
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-22 lg:self-start">
          <dl className="divide-y rounded-2xl border border-border/70 bg-muted/35 px-4 text-[15px]">
            {facts.map(([icon, term, value]) => (
              <div key={term} className="flex items-center justify-between gap-4 py-3">
                <dt className="flex shrink-0 items-center gap-2 text-muted-foreground">
                  {icon}
                  <span>{term}</span>
                </dt>
                <dd className="min-w-0 text-right font-semibold break-words">{value}</dd>
              </div>
            ))}
          </dl>

          {app.sources.length > 0 && (
            <div className="rounded-2xl border border-border/70 bg-muted/25 p-4">
              <h2 className="flex items-center gap-2 text-[15px] font-extrabold">
                <AwardIcon aria-hidden className="size-4.5 text-primary" />
                {t("Recommended by", "收錄與推薦")}
              </h2>
              <ul className="mt-2.5 grid gap-2">
                {app.sources.map((s) => (
                  <li key={s.url + s.label}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-10 items-center justify-between gap-2 rounded-xl border border-border/60 bg-background px-3.5 py-2 text-[14.5px] font-bold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <span>{s.label}</span>
                      <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-border/70 bg-muted/25 p-4">
            <h2 className="text-[15px] font-extrabold">{t("Links", "相關連結")}</h2>
            <ul className="mt-1 divide-y divide-border/50">
              {app.homepage && (
                <li>
                  <External href={app.homepage}>{t("Official website", "官方網站")}</External>
                </li>
              )}
              <li>
                <External href={app.repoUrl}>{t("Source code on GitHub", "GitHub 原始碼")}</External>
              </li>
              {app.release && (
                <li>
                  <External href={app.release.url}>{t("Release notes for this version", "這一版的更新內容")}</External>
                </li>
              )}
              {app.reading.map((r) => (
                <li key={r.url}>
                  <External href={r.url}>
                    <span lang="zh-Hans">{r.label}</span>
                  </External>
                </li>
              ))}
              <li>
                <External href={reportUrl[lang]}>{t("Report a problem with this page", "回報這頁的問題")}</External>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <Section title={t("Similar open-source apps", "類似的開源軟體")} className="pt-0 sm:pt-0">
          <AppGrid lang={lang} apps={related} />
        </Section>
      )}
    </>
  );
}

function TagLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-9.5 items-center rounded-full bg-muted px-3.5 text-[14px] font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
    >
      {children}
    </Link>
  );
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-medium text-primary underline-offset-4 hover:underline"
    >
      {children}
      <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0" />
    </a>
  );
}
