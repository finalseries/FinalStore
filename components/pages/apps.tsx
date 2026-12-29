import { Suspense } from "react";

import { AppBrowser } from "@/components/site/app-browser";
import { AppGrid } from "@/components/site/app-row";
import { PageTitle } from "@/components/site/section";
import { getSummaries, getTags } from "@/lib/catalog";
import { CATEGORY_IDS, PLATFORM_IDS, type Lang, type SourceId } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";

export function appsMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/apps/", {
    title: t("All open-source apps", "全部軟體"),
    description: t(
      "Filter open-source software by platform and purpose, or search for the paid app you want to replace.",
      "依平台和用途篩選開源軟體，也可以搜尋你想換掉的付費軟體。",
    ),
  });
}

export function AppsPage({ lang }: { lang: Lang }) {
  const { t, L } = i18n(lang);
  const apps = getSummaries(lang);
  const top = [...apps].sort((a, b) => b.stars - a.stars).slice(0, 60);
  return (
    <>
      <PageTitle title={t("All apps", "全部軟體")} />
      {/* The plain list is what the static page ships with; the filters take over once the address is known. */}
      <Suspense
        fallback={
          <div className="page-x py-5">
            <AppGrid lang={lang} apps={top} />
          </div>
        }
      >
        <AppBrowser
          top={top}
          total={apps.length}
          tags={getTags(lang).map(({ id, label }) => ({ id, label }))}
          platforms={PLATFORM_IDS.filter((id) => apps.some((a) => a.platforms.includes(id)))}
          categories={CATEGORY_IDS.filter((id) => apps.some((a) => a.category === id))}
          sources={(Object.keys(L.source) as SourceId[]).filter((id) =>
            apps.some((a) => a.sources.some((s) => s.source === id)),
          )}
        />
      </Suspense>
    </>
  );
}
