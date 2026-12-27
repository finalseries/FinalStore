import Link from "next/link";

import { AppGrid } from "@/components/site/app-row";
import { AppIcon } from "@/components/site/app-icon";
import { Hero, type HeroProduct } from "@/components/site/hero";
import { Section } from "@/components/site/section";
import {
  getAlternatives,
  getProducts,
  getRecentlyRecommended,
  getRecentlyUpdated,
  getRising,
  getSummaries,
} from "@/lib/catalog";
import { CATEGORY_IDS } from "@/lib/catalog/types";
import { categoryLabels, formatDate, starsText } from "@/lib/labels";

/** Products most people here know, in the order they appear in the hero. */
const featured = [
  "notion",
  "photoshop",
  "microsoft-office",
  "google-photos",
  "1password",
  "adobe-acrobat",
  "teamviewer",
  "premiere",
  "chatgpt",
  "winrar",
  "evernote",
  "figma",
  "lightroom",
  "spotify",
  "google-drive",
  "slack",
  "snagit",
  "vscode",
];

export default function Home() {
  const products = getProducts();
  const known = featured.flatMap((slug) => products.find((p) => p.slug === slug) ?? []);
  const rest = products.filter((p) => !featured.includes(p.slug));
  const ordered = [...known, ...rest].filter((p) => p.appIds.length >= 2);
  const heroProducts: HeroProduct[] = ordered
    .slice(0, 8)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      kind: p.kind,
      total: p.appIds.length,
      apps: getAlternatives(p.slug)
        .slice(0, 5)
        .map(({ id, name, icon, tagline }) => ({ id, name, icon, tagline })),
    }));

  const recommended = getRecentlyRecommended(9);
  const rising = getRising(9);
  // Without a release, updatedAt is only the last push, which is not a new version.
  const released = getRecentlyUpdated(Infinity)
    .filter((app) => app.version)
    .slice(0, 9);
  const summaries = getSummaries();
  const categories = CATEGORY_IDS.map((id) => ({
    id,
    count: summaries.filter((a) => a.category === id).length,
  })).filter((c) => c.count > 0);

  return (
    <>
      <Hero products={heroProducts} />

      {recommended.length > 0 && (
        <Section title="中文社群最近推薦" description="出現在 HelloGitHub 月刊裡的軟體，從最新一期排起。">
          <AppGrid
            apps={recommended}
            note={(app) => app.sources.find((s) => s.source === "hellogithub")?.label}
          />
        </Section>
      )}

      <div className="bg-muted">
        <Section title="從你在用的軟體找" more={{ href: "/alternatives/", label: "看全部" }}>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {ordered.slice(8, 18).map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/alternatives/${p.slug}/`}
                  prefetch={false}
                  className="flex min-h-18 items-center justify-between gap-4 border-b border-input/70 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="min-w-0">
                    <span className="block text-lg font-bold">{p.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {p.kind}，{p.appIds.length} 個替代品
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-1.5">
                    {getAlternatives(p.slug)
                      .slice(0, 4)
                      .map((app) => (
                        <AppIcon key={app.id} app={app} className="size-10" />
                      ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {rising ? (
        <Section title="這週竄升最快" description="過去 7 天增加的 GitHub 星數。">
          <AppGrid apps={rising} note={(app) => `一週增加 ${starsText(app.starsWeek ?? 0)}`} />
        </Section>
      ) : (
        <Section title="剛發布新版" more={{ href: "/apps/?sort=updated", label: "看更多" }}>
          <AppGrid
            apps={released}
            note={(app) => [app.version, formatDate(app.updatedAt)].filter(Boolean).join("，")}
          />
        </Section>
      )}

      <Section title="依用途找" className="pt-0 sm:pt-0">
        <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/apps/?category=${c.id}`}
                prefetch={false}
                className="flex min-h-14 items-center justify-between gap-2 border-b text-[17px] font-bold outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {categoryLabels[c.id]}
                <span className="text-sm font-normal text-muted-foreground tabular-nums">{c.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
