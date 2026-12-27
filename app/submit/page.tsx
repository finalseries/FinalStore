import type { Metadata } from "next";
import { ExternalLinkIcon } from "lucide-react";

import { PageTitle } from "@/components/site/section";
import { buttonVariants } from "@/components/ui/button";
import { reportUrl, submitUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "推薦軟體",
  description: "推薦你在用的開源軟體，自己寫的也可以。",
};

export default function SubmitPage() {
  return (
    <>
      <PageTitle title="推薦軟體">推薦你在用的開源軟體，自己寫的也可以。</PageTitle>
      <div className="page-x py-6">
        <a
          href={submitUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants(), "h-13 rounded-full px-7 text-base font-bold")}
        >
          到 GitHub 填表單
          <ExternalLinkIcon aria-hidden />
        </a>
        <p className="mt-3 text-muted-foreground">需要 GitHub 帳號，填的內容會公開。</p>

        <div className="mt-10 max-w-[68ch] space-y-9 text-[17px] leading-[1.8] [&_h2]:mb-1 [&_h2]:text-2xl [&_h2]:font-extrabold">
          <section>
            <h2>會收錄什麼</h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>使用開源授權，原始碼放在 GitHub。</li>
              <li>可以直接安裝、執行，或架在自己的主機上，不是給程式引用的函式庫。</li>
              <li>最近兩年內還有更新。</li>
              <li>不是盜版工具，主要用途也沒有違法。</li>
            </ul>
          </section>
          <section>
            <h2>送出之後</h2>
            <p>我們會看過專案再決定要不要收錄，結果會回覆在 GitHub 上。</p>
          </section>
          <section>
            <h2>發現資料有錯</h2>
            <p>
              介紹寫錯、連結失效，或替代關係不對，都可以
              <a
                href={reportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mx-1 font-medium text-primary underline underline-offset-4"
              >
                回報問題
              </a>
              。
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
