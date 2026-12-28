import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AlternativeCandidates, type AlternativeCandidate } from "@/components/site/alternative-candidates";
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
import { isReadyToUse } from "@/lib/get-action";
import { byRecommended } from "@/lib/recommended";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product) return {};
  const names = product.appIds
    .slice(0, 3)
    .flatMap((id) => {
      const [o, r] = id.split("/");
      return getApp(o, r)?.name ?? [];
    });
  return {
    title: `${product.name} 的開源替代品`,
    description: `可以取代 ${product.name}（${product.kind}）的開源軟體：${names.join("、")}。`,
    alternates: { canonical: `/alternatives/${product.slug}/` },
  };
}

export default async function AlternativePage({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();

  const oneYear = 365 * 24 * 60 * 60 * 1000;
  const refNow = Date.parse(getCatalogDate());

  const fullApps = product.appIds
    .flatMap((id) => {
      const [owner, repo] = id.split("/");
      return getApp(owner, repo) ?? [];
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

  const others = getProducts()
    .filter((p) => p.slug !== product.slug && p.appIds.some((id) => product.appIds.includes(id)))
    .slice(0, 8);

  return (
    <>
      <div className="page-x pt-5 sm:pt-8">
        <Breadcrumb>
          <BreadcrumbList className="text-[14px]">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/alternatives/" />}>找替代品</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">{product.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <PageTitle title={`${product.name} 的開源替代品`}>
        以下 {candidates.length} 個開源軟體能做到 {product.name} 的主要用途：{product.kind}。
      </PageTitle>

      <AlternativeCandidates apps={candidates} />

      {others.length > 0 && (
        <Section title="也看看這些軟體的替代品" className="pt-4 sm:pt-6">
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
