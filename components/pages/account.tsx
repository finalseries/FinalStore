import { AccountPanel } from "@/components/site/account";
import { PageTitle } from "@/components/site/section";
import type { Lang } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";
import { site } from "@/lib/site";

export function accountMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/account/", {
    title: t("Account", "帳號"),
    robots: { index: false },
    // The address can hold a sign-in code for a moment.
    referrer: "no-referrer",
  });
}

export function AccountPage({ lang }: { lang: Lang }) {
  const { t } = i18n(lang);
  return (
    <>
      <PageTitle title={t("Account", "帳號")}>
        {site.accountUrl &&
          t(
            "Signing in is optional. It keeps your language the same on all your devices. Favorites stay in this browser.",
            "不登入也能使用全部功能。登入後，你選的語言會在各個裝置保持一致；收藏仍只保存在這個瀏覽器。",
          )}
      </PageTitle>
      <div className="page-x py-6">
        <AccountPanel />
      </div>
    </>
  );
}
