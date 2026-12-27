"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon } from "lucide-react";

import { AppIcon } from "@/components/site/app-icon";
import { SearchButton } from "@/components/site/search";
import { cn } from "@/lib/utils";

export interface HeroProduct {
  slug: string;
  name: string;
  kind: string;
  total: number;
  apps: { id: string; name: string; icon: string | null; tagline: string }[];
}

const tilts = [-7, 4, -3, 6, -5];

export function Hero({ products }: { products: HeroProduct[] }) {
  const [slug, setSlug] = useState(products[0]?.slug);
  const current = products.find((p) => p.slug === slug) ?? products[0];
  if (!current) return null;

  return (
    <div className="overflow-hidden bg-market text-market-foreground">
      <div className="page-x grid gap-x-12 gap-y-8 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-14">
        <div className="lg:pb-14">
          <h1 className="text-[40px] leading-[1.08] font-black sm:text-[56px]">想換掉哪個軟體？</h1>
          <p className="mt-4 max-w-[34ch] text-lg leading-relaxed">
            選一個你在用的付費或封閉軟體，看看有哪些開源的可以接手。
          </p>

          <div role="group" aria-label="選擇要替換的軟體" className="mt-6 flex flex-wrap gap-2">
            {products.map((p) => {
              const active = p.slug === current.slug;
              return (
                <button
                  key={p.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSlug(p.slug)}
                  className={cn(
                    "min-h-11 rounded-full border-2 border-current px-4 text-[15px] font-bold outline-none focus-visible:ring-3 focus-visible:ring-current/40",
                    active ? "bg-market-foreground text-market" : "hover:bg-market-foreground/10",
                  )}
                >
                  {p.name}
                </button>
              );
            })}
          </div>

          <SearchButton className="mt-6 w-full max-w-[460px]" />
        </div>

        <div className="flex min-w-0 flex-col justify-end">
          <p className="mb-4 text-center font-bold" aria-live="polite">
            {current.name}（{current.kind}）可以換成
          </p>
          <div className="relative mx-auto w-full max-w-[540px]">
            {/* The handle rises behind the icons, from the rim of the bag. */}
            <svg
              viewBox="0 0 540 210"
              aria-hidden
              className="absolute inset-x-0 top-0 w-full"
              fill="none"
              strokeWidth="16"
            >
              <path d="M112 215C112 -60 428 -60 428 215" stroke="var(--bag-red)" />
            </svg>

            <ul
              key={current.slug}
              className="relative flex items-end justify-center gap-1.5 px-[7%] pt-[17%] sm:gap-3"
            >
              {current.apps.map((app, i) => (
                <li
                  key={app.id}
                  className="drop-in min-w-0 max-w-[112px] flex-1"
                  style={
                    {
                      "--tilt": `${tilts[i % tilts.length]}deg`,
                      animationDelay: `${i * 60}ms`,
                      marginBottom: i % 2 ? "-2px" : "-16px",
                    } as React.CSSProperties
                  }
                >
                  <Link
                    href={`/apps/${app.id}/`}
                    title={app.name}
                    className="block rounded-[22%] outline-none focus-visible:ring-4 focus-visible:ring-market-foreground"
                  >
                    <AppIcon app={app} eager className="aspect-square size-auto w-full shadow-[0_6px_0_rgb(0_0_0/0.14)]" />
                    <span className="sr-only">{app.name}</span>
                  </Link>
                </li>
              ))}
            </ul>

            {/* The bag's front panel, with a label that lists what is inside. */}
            <div
              className="bag-fabric relative min-h-[250px] px-[8%] pt-9 pb-7"
              style={{ clipPath: "polygon(0 0, 100% 0, 96.5% 100%, 3.5% 100%)" }}
            >
              <div className="absolute inset-x-0 top-0 h-3.5 bg-bag-red" />
              <div className="rounded-lg bg-white p-2 text-[#17202b] shadow-[0_3px_0_rgb(0_0_0/0.18)]">
                <ul>
                  {current.apps.slice(0, 3).map((app) => (
                    <li key={app.id}>
                      <Link
                        href={`/apps/${app.id}/`}
                        className="flex min-h-11 items-center gap-3 rounded-md px-2.5 outline-none hover:bg-black/5 focus-visible:ring-3 focus-visible:ring-[#1a4fa3]"
                      >
                        <span className="shrink-0 font-bold">{app.name}</span>
                        <span className="truncate text-sm text-[#545b65]">{app.tagline}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/alternatives/${current.slug}/`}
                  className="mt-1 flex min-h-11 items-center justify-between gap-2 rounded-md border-t border-black/10 px-2.5 font-bold text-[#1a4fa3] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-[#1a4fa3]"
                >
                  看 {current.name} 的 {current.total} 個替代品
                  <ArrowRightIcon aria-hidden className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
