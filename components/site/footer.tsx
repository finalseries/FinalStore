import Link from "next/link";

import { moreNav, nav, site } from "@/lib/site";
import { formatDate } from "@/lib/labels";

export function Footer({ updated }: { updated: string }) {
  return (
    <footer className="mt-12 border-t">
      <div className="page-x flex flex-wrap justify-between gap-x-12 gap-y-6 py-8 text-[15px]">
        <div className="max-w-[56ch] text-muted-foreground">
          <p className="text-lg font-extrabold text-foreground">{site.name}</p>
          <p className="mt-1">
            下載連結都指向原作者的 GitHub，本站不存放安裝檔，與 GitHub 及文中提到的產品也沒有關係。
          </p>
          <p className="mt-1">資料更新於 {formatDate(updated)}</p>
        </div>
        <nav aria-label="頁尾選單" className="flex flex-wrap gap-x-6">
          {[...nav, ...moreNav].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              {item.label}
            </Link>
          ))}
          <a href={site.repo} className="flex min-h-11 items-center underline-offset-4 hover:underline">
            原始碼（AGPL-3.0）
          </a>
        </nav>
      </div>
    </footer>
  );
}
