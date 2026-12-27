import type { AppSummary, Product, Tag } from "./types";

function normalize(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s._-]+/g, "");
}

export function searchApps(
  apps: AppSummary[],
  products: Product[],
  query: string,
  tags: Tag[] = [],
): AppSummary[] {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return apps;
  const labels = new Map(
    products.map((p) => [
      p.slug,
      [p.name, p.slug, p.kind, ...p.aliases].map(normalize),
    ]),
  );
  const tagLabels = new Map(tags.map(({ id, label }) => [id, label]));
  return apps.filter((app) => {
    const fields = [
      app.name,
      app.id,
      app.repo,
      app.tagline,
      app.language ?? "",
      ...app.tags.flatMap((id) => [id, tagLabels.get(id) ?? ""]),
    ]
      .map(normalize)
      .concat(app.alternativeTo.flatMap((slug) => labels.get(slug) ?? []));
    return terms.every((term) => fields.some((field) => field.includes(term)));
  });
}
