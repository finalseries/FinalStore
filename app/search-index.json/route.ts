import { getProducts, getSummaries, getTags } from "@/lib/catalog";

export const dynamic = "force-static";

/** Loaded by search, filters and favourites when first needed, so pages do not carry the whole catalog. */
export function GET() {
  return Response.json({
    apps: getSummaries(),
    products: getProducts(),
    tags: getTags().map(({ id, label }) => ({ id, label })),
  });
}
