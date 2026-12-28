import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftRightIcon,
  AwardIcon,
  CalendarIcon,
  ClockIcon,
  Code2Icon,
  ExternalLinkIcon,
  GlobeIcon,
  MonitorSmartphoneIcon,
  ScaleIcon,
  StarIcon,
  TagIcon,
} from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { AppGrid } from "@/components/site/app-row";
import { Downloads } from "@/components/site/downloads";
import { LicenseText } from "@/components/site/explain";
import { FavoriteButton } from "@/components/site/favorite-button";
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
import { categoryLabels, formatDate, formatStars, platformLabels } from "@/lib/labels";
import { reportUrl, site } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ owner: string; repo: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllApps().map((app) => {
    const [owner, repo] = app.id.split("/");
    return { owner, repo };
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { owner, repo } = await params;
  const app = getApp(owner, repo);
  if (!app) return {};
  return {
    title: `${app.name}：${app.tagline}`,
    description: app.summary,
    alternates: { canonical: `/apps/${app.id}/` },
  };
}

export default async function AppPage({ params }: Props) {
  const { owner, repo } = await params;
  const app = getApp(owner, repo);
  if (!app) notFound();

  const products = app.alternativeTo.flatMap((slug) => getProduct(slug) ?? []);
  const related = getRelated(app, 6);
  // Some projects moved their releases elsewhere, so an old GitHub file may not be the current version.
  const twoYears = 2 * 365 * 24 * 60 * 60 * 1000;
  const oldRelease =
    app.release && Date.parse(getCatalogDate()) - Date.parse(app.release.publishedAt) > twoYears ? app.release : null;
  const tags = getTags().filter((t) => app.tags.includes(t.id));
  const facts: [React.ReactNode, string, React.ReactNode][] = [
    [<TagIcon key="v" aria-hidden className="size-4" />, "版本", app.version ?? "沒有發布版本"],
    [
      <CalendarIcon key="d" aria-hidden className="size-4" />,
      app.release ? "發布日期" : "最近更新",
      formatDate(app.updatedAt),
    ],
    [
      <MonitorSmartphoneIcon key="p" aria-hidden className="size-4" />,
      "平台",
      app.platforms.map((p) => platformLabels[p]).join("、"),
    ],
    [<ScaleIcon key="l" aria-hidden className="size-4" />, "授權", <LicenseText key="lic" license={app.license} />],
    [
      <StarIcon key="s" aria-hidden className="size-4 text-amber-500" />,
      "GitHub 星數",
      <span key="stars" className="tabular-nums">
        {formatStars(app.stars)}
      </span>,
    ],
    [<ClockIcon key="a" aria-hidden className="size-4" />, "收錄日期", formatDate(app.addedAt)],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.summary,
    applicationCategory: categoryLabels[app.category],
    operatingSystem: app.platforms.map((p) => platformLabels[p]).join(", "),
    softwareVersion: app.version ?? undefined,
    license: app.license,
    url: `${site.url}/apps/${app.id}/`,
    sameAs: [app.repoUrl, app.homepage].filter(Boolean),
    offers: { "@type": "Offer", price: 0, priceCurrency: "TWD" },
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
              <BreadcrumbLink render={<Link href="/apps/" />}>全部軟體</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={`/apps/?category=${app.category}`} />}>
                {categoryLabels[app.category]}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold">{app.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="page-x flex flex-wrap items-center gap-x-7 gap-y-5 pt-4 pb-2 sm:pt-6">
        <AppIcon app={app} eager className="size-24 sm:size-30" />
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-[32px] leading-tight font-extrabold break-words sm:text-[46px]">{app.name}</h1>
          <p className="mt-1.5 text-lg text-muted-foreground sm:text-xl">{app.tagline}</p>
          {products.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {products.map((p) => (
                <Link
                  key={p.slug}
                  href={`/alternatives/${p.slug}/`}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-primary-soft px-3.5 py-1 text-[14px] font-bold text-primary transition-colors hover:bg-primary-soft/75"
                >
                  <ArrowLeftRightIcon aria-hidden className="size-3.5" />
                  可取代 {p.name}
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {app.homepage && (
            <a
              href={app.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-4 text-[15px] font-bold")}
            >
              <GlobeIcon aria-hidden className="size-4" />
              官網
            </a>
          )}
          <a
            href={app.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-4 text-[15px] font-bold")}
          >
            <Code2Icon aria-hidden className="size-4" />
            GitHub
          </a>
          <ShareAppButton appId={app.id} appName={app.name} />
          <FavoriteButton id={app.id} name={app.name} />
        </div>
      </div>

      <div className="page-x grid gap-x-12 gap-y-10 py-8 lg:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0 space-y-10">
          <section aria-label="下載">
            {oldRelease && app.assets.length > 0 && (
              <p className="mb-5 rounded-xl border-2 border-destructive px-4 py-3">
                <strong>GitHub 上的這一版發布於 {formatDate(oldRelease.publishedAt)}。</strong>{" "}
                新版可能在別處發布，下載前請先看
                <a
                  href={app.homepage ?? app.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mx-1 font-medium text-primary underline underline-offset-4"
                >
                  {app.homepage ? "官方網站" : "原專案"}
                </a>
                。
              </p>
            )}
            {app.assets.length > 0 ? (
              <Downloads assets={app.assets} supported={app.platforms} helpUrl={app.homepage ?? app.repoUrl} />
            ) : (
              <NoDownloads app={app} />
            )}
          </section>

          <ScreenshotsGallery name={app.name} screenshots={app.screenshots} />

          <section>
            <h2 className="text-2xl font-extrabold">這是什麼</h2>
            <p className="mt-2 max-w-[66ch] text-[17px] leading-[1.8]">{app.summary}</p>
            {(tags.length > 0 || app.language) && (
              <ul aria-label="標籤" className="mt-4 flex flex-wrap gap-2">
                {tags.map((t) => (
                  <li key={t.id}>
                    <TagLink href={`/apps/?tag=${t.id}`}>{t.label}</TagLink>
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

          {app.history.length > 1 && (
            <section>
              <h2 className="sr-only">歷史版本</h2>
              <Accordion className="border-y">
                <AccordionItem value="history">
                  <AccordionTrigger className="min-h-14 items-center text-base font-bold">
                    歷史版本（最近 {app.history.length} 版）
                  </AccordionTrigger>
                  <AccordionContent>
                    <ul className="divide-y">
                      {app.history.map((h) => (
                        <li key={h.tag} className="flex flex-wrap items-center gap-x-4">
                          <External href={h.url}>{h.tag}</External>
                          {h.prerelease && <span className="text-[15px] text-muted-foreground">預先發布版</span>}
                          <span className="ml-auto text-[15px] text-muted-foreground tabular-nums">
                            {formatDate(h.publishedAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-6 lg:sticky lg:top-22 lg:self-start">
          <dl className="divide-y rounded-2xl border border-border/70 bg-muted/30 px-4">
            {facts.map(([icon, term, value]) => (
              <div key={term} className="flex items-center justify-between gap-4 py-3 text-[15px]">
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
              <h2 className="flex items-center gap-2 font-extrabold">
                <AwardIcon aria-hidden className="size-4.5 text-primary" />
                收錄與推薦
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
            <h2 className="font-extrabold">相關連結</h2>
            <ul className="mt-1 divide-y divide-border/50">
              <li>
                <External href={app.repoUrl}>GitHub 原始碼</External>
              </li>
              {app.homepage && (
                <li>
                  <External href={app.homepage}>官方網站</External>
                </li>
              )}
              {app.release && (
                <li>
                  <External href={app.release.url}>這一版的更新內容</External>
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
                <External href={reportUrl}>回報這頁的問題</External>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <Section title="類似的開源軟體" className="pt-0 sm:pt-0">
          <AppGrid apps={related} />
        </Section>
      )}
    </>
  );
}

function NoDownloads({ app }: { app: { platforms: string[]; repoUrl: string; homepage: string | null } }) {
  const hosted = app.platforms.includes("selfhosted");
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/40 p-5">
      <p className="text-lg font-bold">{hosted ? "要自己架在主機或 NAS 上" : "GitHub 上沒有安裝檔"}</p>
      <p className="mt-1 text-muted-foreground">
        {hosted ? "這類軟體多半用 Docker 安裝，步驟請看官方說明。" : "請到官方網站看取得方式。"}
      </p>
      <a
        href={app.homepage ?? app.repoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants(), "mt-4 h-12 rounded-xl px-5 text-base")}
      >
        {hosted ? "看安裝說明" : "前往官方網站"}
        <ExternalLinkIcon aria-hidden />
      </a>
    </div>
  );
}

function TagLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-10 items-center rounded-full bg-muted px-4 text-[15px] font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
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
      className="inline-flex min-h-10.5 items-center gap-1.5 text-[15px] font-medium text-primary underline-offset-4 hover:underline"
    >
      {children}
      <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0" />
    </a>
  );
}
