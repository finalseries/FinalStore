import { Link } from "@/components/site/lang";

import type { Lang } from "@/lib/catalog/types";
import { i18n } from "@/lib/i18n";
import { moreNav, nav, site } from "@/lib/site";

export function Footer({ lang, updated }: { lang: Lang; updated: string }) {
  const { t, L } = i18n(lang);
  return (
    <footer className="mt-12 border-t">
      <div className="page-x flex flex-wrap justify-between gap-x-12 gap-y-6 py-8 text-[15px]">
        <div className="max-w-[56ch] text-muted-foreground">
          <p className="text-lg font-extrabold text-foreground">{site.name}</p>
          <p className="mt-1">
            {t(
              "Downloads come straight from the authors on GitHub. This site hosts no installers and is not affiliated with GitHub or the products it mentions.",
              "下載連結都指向原作者的 GitHub，本站不存放安裝檔，與 GitHub 及文中提到的產品也沒有關係。",
            )}
          </p>
          <p className="mt-1">{t("Data updated", "資料更新於")} {L.date(updated)}</p>
        </div>
        <nav aria-label={t("Footer", "頁尾選單")} className="flex flex-wrap gap-x-6">
          {[...nav, ...moreNav].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              {item.label[lang]}
            </Link>
          ))}
          <a href={site.repo} className="flex min-h-11 items-center underline-offset-4 hover:underline">
            {t("Source code (AGPL-3.0)", "原始碼（AGPL-3.0）")}
          </a>
        </nav>
      </div>
    </footer>
  );
}
