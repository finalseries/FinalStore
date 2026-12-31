import type { Metadata } from "next";

import { Shell, shellMetadata } from "@/components/pages/shell";
import { NotFoundActions } from "@/components/site/not-found-actions";
import { PageTitle } from "@/components/site/section";

export const metadata: Metadata = { ...shellMetadata("en"), title: "Page not found | FinalStore" };

/** The host serves this one file for every unknown address, in either language. */
export default function NotFound() {
  return (
    <Shell lang="en" oneLanguage>
      <PageTitle title="Page not found">
        The address may be wrong, or the app is no longer listed. Try a search, or start from one of these pages.
      </PageTitle>
      <div className="page-x py-6">
        <NotFoundActions />
      </div>
    </Shell>
  );
}
