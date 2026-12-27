import { getAllApps } from "@/lib/catalog";

export const dynamic = "force-static";

/** What the explore page shows on top of the search index. */
export type ExploreDetails = Record<string, { summary: string; screenshots: string[] }>;

export function GET() {
  const details: ExploreDetails = Object.fromEntries(
    getAllApps().map(({ id, summary, screenshots }) => [id, { summary, screenshots }]),
  );
  return Response.json(details);
}
