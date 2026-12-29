import { notFound } from "next/navigation";

import { AlternativeCandidates, type AlternativeCandidate } from "@/components/site/alternative-candidates";
import { Link } from "@/components/site/lang";
import { PageTitle, Section } from "@/components/site/section";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getApp, getCatalogDate, getProduct, getProducts } from "@/lib/catalog";
import type { Lang } from "@/lib/catalog/types";
import { isReadyToUse } from "@/lib/get-action";
import { i18n, pageMetadata, plural } from "@/lib/i18n";
import { byRecommended } from "@/lib/recommended";

export const alternativeParams = () => getProducts("en").map((p) => ({ slug: p.slug }));

export function alternativeMetadata(lang: Lang, slug: string) {
  const { t, L } = i18n(lang);
  const product = getProduct(lang, slug);
  if (!product) return {};
  const names = product.appIds
    .slice(0, 3)
    .flatMap((id) => {
      const [o, r] = id.split("/");
      return getApp(lang, o, r)?.name ?? [];
    });
  return pageMetadata(lang, `/alternatives/${product.slug}/`, {
    title: t(`Open-source alternatives to ${product.name}`, `${product.name} 的開源替代品`),
    description: t(
      `Open-source software that can replace ${product.name} (${product.kind}): ${L.list(names)}.`,
      `可以取代 ${product.name}（${product.kind}）的開源軟體：${L.list(names)}。`,
    ),
  });
}

export function AlternativePage({ lang, slug }: { lang: Lang; slug: string }) {
  const { t } = i18n(lang);
  const product = getProduct(lang, slug);
  if (!product) notFound();

  const oneYear = 365 * 24 * 60 * 60 * 1000;
  const refNow = Date.parse(getCatalogDate());

  const fullApps = product.appIds
    .flatMap((id) => {
      const [owner, repo] = id.split("/");
      return getApp(lang, owner, repo) ?? [];
    })
    // Order by community recommendation count first, then stars, so mirrored flagship apps aren't buried.
    .sort((a, b) => Number(isReadyToUse(b)) - Number(isReadyToUse(a)) || byRecommended(a, b));

  const candidates: AlternativeCandidate[] = fullApps.map((app) => ({
    id: app.id,
    name: app.name,
    tagline: app.tagline,
    summary: app.summary,
    icon: app.icon,
    category: app.category,
    platforms: app.platforms,
    files: [...new Set(app.assets.map((a) => a.platform))],
    screenshot: app.screenshots[0] ?? null,
    stars: app.stars,
    updatedAt: app.updatedAt,
    stale: refNow - Date.parse(app.updatedAt) > oneYear,
    sources: [...new Set(app.sources.map((s) => s.source))],
    readyToUse: isReadyToUse(app),
  }));

  const others = getProducts(lang)
    .filter((p) => p.slug !== product.slug && p.appIds.some((id) => product.appIds.includes(id)))
    .slice(0, 8);

  return (
    <>
      <div className="page-x pt-5 sm:pt-8">
        <Breadcrumb>
          <BreadcrumbList className="text-[14px]">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/alternatives/" />}>{t("Alternatives", "找替代品")}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">{product.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <PageTitle title={t(`Open-source alternatives to ${product.name}`, `${product.name} 的開源替代品`)}>
        {t(
          `${plural(candidates.length, "open-source app")} that can do the main job of ${product.name}: ${product.kind}.`,
          `以下 ${candidates.length} 個開源軟體能做到 ${product.name} 的主要用途：${product.kind}。`,
        )}
      </PageTitle>

      <AlternativeCandidates apps={candidates} />

      {others.length > 0 && (
        <Section title={t("Alternatives to similar apps", "也看看這些軟體的替代品")} className="pt-4 sm:pt-6">
          <ul className="flex flex-wrap gap-2">
            {others.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/alternatives/${p.slug}/`}
                  prefetch={false}
                  className="inline-flex min-h-11 items-center rounded-xl bg-muted px-4 font-bold transition-colors hover:bg-accent"
                >
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
