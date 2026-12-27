import Link from "next/link";

import { PageTitle } from "@/components/site/section";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <>
      <PageTitle title="找不到這個頁面">網址可能打錯了，或這個軟體已經下架。</PageTitle>
      <div className="page-x py-8">
        <Link href="/apps/" className={cn(buttonVariants(), "h-12 rounded-xl px-5 text-base")}>
          看全部軟體
        </Link>
      </div>
    </>
  );
}
