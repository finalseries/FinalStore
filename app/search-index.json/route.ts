import { getProducts, getSummaries } from "@/lib/catalog";

export const dynamic = "force-static";

/** Loaded by the search dialog the first time it opens, so other pages do not carry the whole catalog. */
export function GET() {
  return Response.json({ apps: getSummaries(), products: getProducts() });
}
