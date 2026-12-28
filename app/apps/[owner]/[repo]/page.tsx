import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLinkIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { AppGrid } from "@/components/site/app-row";
import { AllFiles, PrimaryGet } from "@/components/site/downloads";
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
import { getAllApps, getApp, getCatalogDate, getProduct, getRelated, getTags } from "@/lib/catalog";
import { categoryLabels, formatDate, formatStars, platformLabels } from "@/lib/labels";
import { reportUrl, site } from "@/lib/site";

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
  const facts: [string, React.ReactNode][] = [
    ["版本", app.version ?? "未標示版本"],
    [app.release ? "發布日期" : "最近更新", formatDate(app.updatedAt)],
    ["支援平台", app.platforms.map((p) => platformLabels[p]).join("、")],
    ["開源授權", <LicenseText key="lic" license={app.license} />],
    [
      "GitHub 星數",
      <span key="stars" className="tabular-nums">
        {formatStars(app.stars)}
      </span>,
    ],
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
              <BreadcrumbPage className="font-medium">{app.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="page-x grid gap-x-12 gap-y-6 pt-4 pb-4 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_328px] lg:items-start">
        <div className="flex items-start gap-5 sm:items-center sm:gap-7">
          <AppIcon app={app} eager className="size-20 sm:size-28" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[28px] leading-tight font-extrabold break-words sm:text-[42px]">{app.name}</h1>
            <p className="mt-1.5 text-[17px] leading-normal text-muted-foreground sm:text-xl">{app.tagline}</p>
            {products.length > 0 && (
              <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted-foreground">
                <span>可取代</span>
                {products.map((p, i) => (
                  <span key={p.slug}>
                    <Link
                      href={`/alternatives/${p.slug}/`}
                      className="font-bold text-primary underline-offset-4 hover:underline"
                    >
                      {p.name}
                    </Link>
                    {i < products.length - 1 && "、"}
                  </span>
                ))}
              </p>
            )}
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
            oldReleaseDate={oldRelease ? formatDate(oldRelease.publishedAt) : null}
          />
          <div className="flex items-center gap-2">
            <FavoriteButton id={app.id} name={app.name} className="flex-1" />
            <ShareAppButton appId={app.id} appName={app.name} />
          </div>
        </div>
      </div>

      <div className="page-x grid gap-x-12 gap-y-10 py-6 lg:grid-cols-[minmax(0,1fr)_328px]">
        <div className="min-w-0 space-y-9">
          <section aria-label="軟體介紹">
            <p className="max-w-[66ch] text-[17px] leading-[1.8]">{app.summary}</p>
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

          <ScreenshotsGallery name={app.name} screenshots={app.screenshots} />

          {(app.assets.length > 0 || app.history.length > 1) && (
            <section aria-label="檔案與版本紀錄">
              <AllFiles assets={app.assets} supported={app.platforms} helpUrl={app.homepage ?? app.repoUrl} />
              {app.history.length > 1 && (
                <Accordion className={app.assets.length === 0 ? "border-y" : "border-b"}>
                  <AccordionItem value="history">
                    <AccordionTrigger className="min-h-14 items-center text-base font-bold">
                      歷史版本（最近 {app.history.length} 版）
                    </AccordionTrigger>
                    <AccordionContent>
                      <ul className="divide-y">
                        {app.history.map((h) => (
                          <li key={h.tag} className="flex flex-wrap items-center gap-x-4">
                            <External href={h.url}>{h.tag}</External>
                            {h.prerelease && <span className="text-[14px] text-muted-foreground">預先發布版</span>}
                            <span className="ml-auto text-[14px] text-muted-foreground tabular-nums">
                              {formatDate(h.publishedAt)}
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

        <aside className="min-w-0 space-y-6 lg:sticky lg:top-22 lg:self-start">
          <dl className="divide-y border-y text-[15px]">
            {facts.map(([term, value]) => (
              <div key={term} className="flex items-center justify-between gap-4 py-3">
                <dt className="shrink-0 text-muted-foreground">{term}</dt>
                <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>

          {app.sources.length > 0 && (
            <div>
              <h2 className="text-[15px] font-bold text-foreground">收錄與推薦</h2>
              <ul className="mt-1">
                {app.sources.map((s) => (
                  <li key={s.url + s.label}>
                    <External href={s.url}>{s.label}</External>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t pt-5">
            <h2 className="text-[15px] font-bold text-foreground">連結</h2>
            <ul className="mt-1">
              {app.homepage && (
                <li>
                  <External href={app.homepage}>官方網站</External>
                </li>
              )}
              <li>
                <External href={app.repoUrl}>GitHub 原始碼</External>
              </li>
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

function TagLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex min-h-9 items-center rounded-lg bg-muted px-3.5 text-[14px] font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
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
