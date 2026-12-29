import { Elsewhere } from "@/components/site/elsewhere";
import { PageTitle, Section } from "@/components/site/section";
import type { Lang } from "@/lib/catalog/types";
import { i18n, pageMetadata } from "@/lib/i18n";
import { reportUrl, site } from "@/lib/site";
import { cn } from "@/lib/utils";

export function aboutMetadata(lang: Lang) {
  const { t } = i18n(lang);
  return pageMetadata(lang, "/about/", {
    title: t("About", "關於"),
    description: t(
      `Where ${site.name} gets its data, what it lists and how downloads work.`,
      `${site.name} 的資料來源、收錄標準和下載方式。`,
    ),
  });
}

const link = "font-medium text-primary underline underline-offset-4";

export function AboutPage({ lang }: { lang: Lang }) {
  const { t } = i18n(lang);
  return (
    <>
      <PageTitle title={t(`About ${site.name}`, `關於 ${site.name}`)}>
        {t(
          "Start from an app you use now and find open-source software that can take over.",
          "幫你從正在用的軟體，找到可以接手的開源軟體。",
        )}
      </PageTitle>
      <div className="page-x py-10">
        <div className="max-w-[68ch] space-y-9 text-[17px] leading-[1.8] [&_h2]:mb-1 [&_h2]:text-2xl [&_h2]:font-extrabold">
          {t(<English />, <Chinese />)}
        </div>
      </div>

      <Section
        title={t("Other places to find open-source software", "其他常介紹開源軟體的地方")}
        description={t("If nothing here fits, try one of these sites.", "如果在這裡沒找到適合的，也可以逛逛這些網站。")}
      >
        <Elsewhere lang={lang} />
      </Section>
    </>
  );
}

function English() {
  return (
    <>
      <section>
        <h2>Downloads</h2>
        <p>
          Download buttons link straight to the files the authors publish on GitHub. This site does not store or forward
          them. When GitHub provides a SHA256 checksum we show it, so you can check that a file is complete and unchanged.
        </p>
      </section>
      <section>
        <h2>What gets listed</h2>
        <p>
          Only projects with an open-source license that have not been archived. AI helped choose the apps and write the
          descriptions, so there may be mistakes. Please{" "}
          <a className={link} href={reportUrl.en}>
            report them
          </a>
          . We have not reviewed the code of each app, and a listing is not a safety guarantee. Look at the project itself
          before you install anything.
        </p>
      </section>
      <section>
        <h2>What &ldquo;replaces&rdquo; means</h2>
        <p>
          The app can do the main job of the product it is listed under. It may lack some features, and it may not open
          your existing files.
        </p>
      </section>
      <section>
        <h2>Where the data comes from</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>Versions, files, stars and licenses come from GitHub.</li>
          <li>
            Self-hosted services are checked against{" "}
            <a className={link} href="https://github.com/awesome-selfhosted/awesome-selfhosted-data">
              awesome-selfhosted
            </a>
            , licensed under{" "}
            <a className={link} href="https://creativecommons.org/licenses/by-sa/3.0/">
              CC BY-SA 3.0
            </a>
            .
          </li>
          <li>
            Recommendations also come from two Chinese publications,{" "}
            <a className={link} href="https://hellogithub.com/">
              HelloGitHub
            </a>{" "}
            and{" "}
            <a className={link} href="https://github.com/ruanyf/weekly">
              Ruan Yifeng&rsquo;s Weekly
            </a>
            . We record only the issue number and a link.
          </li>
          <li>
            Alternatives are checked against the public list of{" "}
            <a className={link} href="https://openalternative.co/">
              OpenAlternative
            </a>
            .
          </li>
        </ul>
        <p className="mt-2">App names and icons belong to their owners.</p>
      </section>
    </>
  );
}

function Chinese() {
  return (
    <>
      <section>
        <h2>下載</h2>
        <p>
          按下載會直接連到原作者在 GitHub 發布的檔案，本站不存放、也不轉送安裝檔。GitHub 有提供 SHA256
          時會一起列出，你可以用它確認檔案沒有損壞或被換掉。
        </p>
      </section>
      <section>
        <h2>收錄標準</h2>
        <p>
          只收使用開源授權、而且沒有封存的專案。軟體清單和中文介紹由 AI 協助整理，可能有錯，歡迎{" "}
          <a className={link} href={reportUrl.zh}>
            回報
          </a>
          。本站沒有逐一檢查程式碼，被收錄不代表安全保證，安裝前請先看過原專案。
        </p>
      </section>
      <section>
        <h2>「可以取代」的意思</h2>
        <p>指能做到那個軟體的主要用途，不代表功能完全相同，也不保證能開啟原本的檔案。</p>
      </section>
      <section>
        <h2>資料來源</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>版本、檔案、星數和授權來自 GitHub。</li>
          <li>
            自架服務參考{" "}
            <a className={link} href="https://github.com/awesome-selfhosted/awesome-selfhosted-data">
              awesome-selfhosted
            </a>
            ，採用{" "}
            <a className={link} href="https://creativecommons.org/licenses/by-sa/3.0/deed.zh-hant">
              CC BY-SA 3.0
            </a>{" "}
            授權。
          </li>
          <li>
            中文推薦紀錄來自{" "}
            <a className={link} href="https://hellogithub.com/">
              HelloGitHub
            </a>{" "}
            和
            <a className={cn(link, "mx-1")} href="https://github.com/ruanyf/weekly">
              阮一峰週刊
            </a>
            ，本站只記錄期數和連結。
          </li>
          <li>
            替代品參考{" "}
            <a className={link} href="https://openalternative.co/">
              OpenAlternative
            </a>{" "}
            的公開清單。
          </li>
          <li>
            部分軟體頁附上{" "}
            <a className={link} href="https://hiwiki.org/zh/">
              hiwiki
            </a>{" "}
            的中文指南連結。
          </li>
        </ul>
        <p className="mt-2">軟體名稱和圖示屬於各自的作者。</p>
      </section>
    </>
  );
}
