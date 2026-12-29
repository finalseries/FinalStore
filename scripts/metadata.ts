import { z } from "zod";
import tagRows from "../data/tags.json";
import guideRows from "../data/guides.json";
import additions from "../data/tag-supplements.json";
import type { TagData, Release } from "../lib/catalog/types";
import type { Facts } from "./github";
import { releaseLink } from "./assets";

const tagIndex = new Map<string, string>();
const slug = z.string().regex(/^[a-z0-9-]+$/);
const tagLabel = z.string().trim().min(1);
export const tags: TagData[] = tagRows.map(({ id, label, labelEn, aliases }) => {
  for (const key of [id, ...aliases]) {
    if (tagIndex.has(key)) throw Error("Duplicate topic: " + key);
    tagIndex.set(slug.parse(key), id);
  }
  return { id, label: tagLabel.parse(label), labelEn: tagLabel.parse(labelEn) };
});

const supplements: Record<string, string[]> = additions;
for (const id of Object.values(supplements).flat()) {
  if (tagIndex.get(id) !== id) throw Error("Unknown supplemental tag: " + id);
}
export function topicTags(topics: string[], ids: string[] = []) {
  const extra = ids.flatMap((id) => supplements[id] ?? []);
  return Array.from(
    new Set([
      ...extra,
      ...topics.flatMap((topic) => tagIndex.get(topic.toLowerCase()) ?? []),
    ]),
  ).slice(0, 6);
}

const guides = z
  .array(
    z.object({
      label: z.string().trim().min(1),
      url: z.url().regex(/^https:\/\/hiwiki\.org\/zh\/articles\/[a-z0-9-]+\/$/),
      repos: z.array(z.string()),
    }),
  )
  .parse(guideRows);

export function readingFor(ids: string[]) {
  return guides
    .filter((g) => g.repos.some((repo) => ids.includes(repo)))
    .map(({ label, url }) => ({ label, url }));
}

export function releaseHistory(
  f: Facts,
  id: string,
  latest: Release | null,
): Release[] {
  const entries = new Map<string, Release>();
  for (const r of f.releases.nodes) {
    if (r.isDraft || !r.publishedAt || !releaseLink(r.url, id, "tag")) continue;
    entries.set(r.url, {
      tag: r.tagName,
      publishedAt: r.publishedAt,
      url: r.url,
      prerelease: r.isPrerelease,
    });
  }
  // GitHub may designate a stable release older than the ten latest previews.
  if (latest) entries.delete(latest.url);
  const byDate = (a: Release, b: Release) =>
    b.publishedAt.localeCompare(a.publishedAt);
  const list = [...entries.values()].sort(byDate).slice(0, latest ? 9 : 10);
  if (latest) list.push(latest);
  return list.sort(byDate);
}
