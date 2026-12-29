import { AppGrid } from "@/components/site/app-row";
import { PageTitle, Section } from "@/components/site/section";
import { getSummaries } from "@/lib/catalog";
import { CATEGORY_IDS, type Lang } from "@/lib/catalog/types";
import { categoryIcons } from "@/lib/category-icons";
import { i18n, pageMetadata } from "@/lib/i18n";

export function selfHostedMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/self-hosted/", {
    title: t("Self-hosted software", "自架服務"),
    description: t(
      "Open-source services you can run on your own server or NAS, sorted by purpose.",
      "能架在自己的主機或 NAS 上的開源服務，依用途分類。",
    ),
  });
}

export function SelfHostedPage({ lang }: { lang: Lang }) {
  const { t, L } = i18n(lang);
  const apps = getSummaries(lang)
    .filter((a) => a.platforms.includes("selfhosted"))
    .sort((a, b) => b.stars - a.stars);

  const groups = CATEGORY_IDS.map((id) => ({
    id,
    list: apps.filter((a) => a.category === id),
  })).filter((g) => g.list.length > 0);

  return (
    <>
      <PageTitle title={t("Self-hosted", "自架服務")}>
        {t(
          `${apps.length} services you can run on your own server or NAS, so your data stays with you. Most need Docker and take more time to set up than ordinary apps.`,
          `共收錄 ${apps.length} 套能裝在自己主機或 NAS 上的服務，資料留在家裡。多半要會用 Docker，比一般軟體花時間。`,
        )}
      </PageTitle>

      <nav
        aria-label={t("Jump to a category", "自架服務分類快速跳轉")}
        className="sticky top-16 z-30 mt-4 border-y border-border/70 bg-background/85 backdrop-blur-md supports-backdrop-filter:bg-background/75 sm:top-18"
      >
        <ul className="page-x flex items-center gap-1.5 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {groups.map(({ id, list }) => {
            const Icon = categoryIcons[id];
            return (
              <li key={id} className="shrink-0">
                <a
                  href={`#cat-${id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-[14px] font-bold transition-colors outline-none hover:bg-primary-soft hover:text-primary focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <Icon aria-hidden className="size-3.5 text-primary" />
                  <span>{L.category[id]}</span>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">{list.length}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {groups.map(({ id, list }) => {
        const Icon = categoryIcons[id];
        return (
          <Section
            key={id}
            id={`cat-${id}`}
            title={t(`${L.category[id]} (${list.length})`, `${L.category[id]}（${list.length}）`)}
            icon={
              <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon aria-hidden className="size-4.5" />
              </span>
            }
            className="scroll-mt-32 py-7 sm:py-9"
          >
            <AppGrid lang={lang} apps={list} />
          </Section>
        );
      })}
    </>
  );
}
