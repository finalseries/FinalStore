import { AlternativesBrowser } from "@/components/site/alternatives-browser";
import { toProductCardData } from "@/components/site/product-card";
import { PageTitle } from "@/components/site/section";
import { getProducts } from "@/lib/catalog";
import type { Lang } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";

export function alternativesMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/alternatives/", {
    title: t("Open-source alternatives to paid software", "找付費軟體的開源替代品"),
    description: t(
      "Look up a paid or closed app you use and find open-source software that can take over.",
      "從你正在用的付費或封閉軟體，找到能接手的開源軟體。",
    ),
  });
}

export function AlternativesPage({ lang }: { lang: Lang }) {
  const { t } = i18n(lang);
  const items = getProducts(lang).map((product) => toProductCardData(lang, product));
  return (
    <>
      <PageTitle title={t("Alternatives", "找替代品")}>
        {t(
          `Start from any of ${items.length} paid or closed apps. The features never match exactly, so check the description and screenshots before you switch.`,
          `從你正在用的 ${items.length} 款付費或封閉軟體找起。功能不會完全一樣，換之前先看看介紹和畫面。`,
        )}
      </PageTitle>
      <AlternativesBrowser items={items} />
    </>
  );
}
