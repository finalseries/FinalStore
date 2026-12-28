import { NotFoundActions } from "@/components/site/not-found-actions";
import { PageTitle } from "@/components/site/section";

export default function NotFound() {
  return (
    <>
      <PageTitle title="找不到這個頁面">網址可能打錯了，或這個軟體已經下架。可以直接搜尋或換個地方逛逛。</PageTitle>
      <div className="page-x py-6">
        <NotFoundActions />
      </div>
    </>
  );
}
