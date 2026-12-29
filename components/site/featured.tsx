import { Link } from "@/components/site/lang";
import { ArrowLeftRightIcon } from "lucide-react";

import productsData from "@/data/products.json";
import { AppIcon } from "@/components/site/app-icon";
import { ViewPill } from "@/components/site/app-row";
import type { Lang } from "@/lib/catalog/types";
import type { Feature } from "@/lib/features";
import { i18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const productNames = new Map(productsData.map((p) => [p.slug, p.name]));

const card =
  "group relative flex overflow-hidden rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const zoom =
  "transition-transform duration-500 ease-out group-hover:scale-[1.025] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

function Shot({ src, className, eager = false }: { src: string; className?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}

function ReplaceTag({ lang, slugs, dark }: { lang: Lang; slugs: string[]; dark?: boolean }) {
  const first = slugs.map((s) => productNames.get(s)).find(Boolean);
  if (!first) return null;
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-bold backdrop-blur-xs",
        dark ? "bg-white/15 text-white" : "bg-black/8 text-[#16181d]",
      )}
    >
      <ArrowLeftRightIcon aria-hidden className="size-3" />
      {i18n(lang).t("Replaces", "可取代")} {first}
    </span>
  );
}

/** One large card and two small ones, filled with the apps' own screenshots. */
export function LeadFeatures({ lang, features }: { lang: Lang; features: Feature[] }) {
  const [big, ...small] = features;
  if (!big) return null;
  return (
    <ul className="grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-[1.62fr_1fr] lg:grid-rows-[repeat(2,264px)]">
      <li className="md:col-span-2 lg:col-span-1 lg:row-span-2">
        <Link
          href={`/apps/${big.app.id}/`}
          className={cn(card, "h-full flex-col", big.dark ? "text-white" : "text-[#16181d]")}
          style={{ backgroundColor: big.color }}
        >
          <span className="relative block aspect-[16/10] min-h-0 overflow-hidden bg-black/10 lg:aspect-auto lg:flex-1">
            <Shot src={big.shot} eager className={cn("size-full object-cover object-top", zoom)} />
            {big.app.alternativeTo.length > 0 && (
              <span className="absolute top-4 left-4">
                <ReplaceTag lang={lang} slugs={big.app.alternativeTo} dark={big.dark} />
              </span>
            )}
          </span>
          <span className="flex items-center gap-4 p-5 sm:gap-5 sm:px-7 sm:py-7">
            <AppIcon app={big.app} eager className="size-14 sm:size-16" />
            <span className="min-w-0 flex-1">
              <span className="block text-xl leading-tight font-extrabold sm:text-[26px]">{big.app.name}</span>
              <span className="mt-1 block opacity-85">{big.app.tagline}</span>
            </span>
            <ViewPill lang={lang} className="bg-white text-[#16181d] shadow-xs max-sm:hidden" />
          </span>
        </Link>
      </li>
      {small.map((f) => (
        <li key={f.app.id}>
          <Link
            href={`/apps/${f.app.id}/`}
            className={cn(
              card,
              "h-[236px] flex-col justify-between p-6 lg:h-full lg:p-7",
              f.dark ? "text-white" : "text-[#16181d]",
            )}
            style={{ backgroundColor: f.color }}
          >
            <Shot
              src={f.shot}
              className={cn(
                "absolute top-[20%] left-[48%] h-[75%] w-auto max-w-none origin-left rounded-xl shadow-lg",
                zoom,
              )}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-[62%]"
              style={{
                background: `linear-gradient(90deg, ${f.color} 55%, transparent 100%)`,
              }}
            />
            <span className="relative flex flex-col gap-2">
              <ReplaceTag lang={lang} slugs={f.app.alternativeTo} dark={f.dark} />
              <span className="max-w-[12ch] text-xl leading-snug font-extrabold whitespace-pre-line sm:text-2xl">
                {f.headline}
              </span>
            </span>
            <span className="relative flex items-center gap-3 font-bold">
              <AppIcon app={f.app} className="size-11" />
              {f.app.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
