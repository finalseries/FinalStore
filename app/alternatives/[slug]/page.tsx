import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StarIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { FavoriteButton } from "@/components/site/favorite-button";
import { PageTitle, Section } from "@/components/site/section";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getAlternatives, getProduct, getProducts } from "@/lib/catalog";
import { formatDate, platformLabels, starsText } from "@/lib/labels";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product) return {};
  const names = getAlternatives(product.slug).slice(0, 3).map((a) => a.name);
  return {
    title: `${product.name} 的開源替代品`,
    description: `可以取代 ${product.name}（${product.kind}）的開源軟體：${names.join("、")}。`,
    alternates: { canonical: `/alternatives/${product.slug}/` },
  };
}

export default async function AlternativePage({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  const apps = getAlternatives(product.slug);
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
              <BreadcrumbPage className="font-semibold">{product.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <PageTitle title={`${product.name} 的開源替代品`}>
        以下 {apps.length} 個開源軟體能做到 {product.name} 的主要用途：{product.kind}。
      </PageTitle>

      <ol className="page-x divide-y py-4">
        {apps.map((app) => (
          <li key={app.id} className="group relative flex items-center gap-2">
            <Link
              href={`/apps/${app.id}/`}
              prefetch={false}
              className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-2 rounded-2xl py-5 pr-2 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:grid-cols-[auto_minmax(0,1fr)_260px]"
            >
              <AppIcon app={app} className="size-16 sm:size-20" />
              <span className="min-w-0">
                <span className="block text-xl font-extrabold transition-colors group-hover:text-primary sm:text-2xl">
                  {app.name}
                </span>
                <span className="mt-0.5 block text-[16.5px] text-foreground/90">{app.tagline}</span>
              </span>
              <span className="col-span-full text-[14.5px] text-muted-foreground md:col-span-1">
                <span className="block font-semibold text-foreground">
                  {app.platforms.map((p) => platformLabels[p]).join("、")}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1.5">
                  <StarIcon aria-hidden className="size-3.5 fill-amber-400 text-amber-500" />
                  <span className="font-semibold text-foreground/85 tabular-nums">{starsText(app.stars)}</span>
                  <span>· {formatDate(app.updatedAt)} 更新</span>
                </span>
              </span>
            </Link>
            <FavoriteButton id={app.id} name={app.name} compact subtle />
          </li>
        ))}
      </ol>

      {others.length > 0 && (
        <Section title="也看看這些軟體的替代品" className="pt-4 sm:pt-6">
          <ul className="flex flex-wrap gap-2">
            {others.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/alternatives/${p.slug}/`}
                  prefetch={false}
                  className="inline-flex min-h-11 items-center rounded-full bg-muted px-4 font-semibold transition-colors hover:bg-accent"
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
