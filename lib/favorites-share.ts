import type { AppSummary } from "@/lib/catalog/types";
import { categoryLabels, platformLabels, starsText } from "@/lib/labels";

const REPO_ID = /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i;

export function encodeFavoritesParam(ids: readonly string[]): string {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of ids) {
    const id = raw.trim().toLowerCase();
    if (!REPO_ID.test(id) || seen.has(id)) continue;
    seen.add(id);
    clean.push(id);
  }
  return clean.join(",");
}

export function parseFavoritesParam(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim().toLowerCase();
    if (!REPO_ID.test(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function buildFavoritesMarkdown(apps: readonly AppSummary[], siteOrigin: string): string {
  const base = siteOrigin.replace(/\/$/, "");
  const lines: string[] = [
    "# 我的開源軟體裝機清單",
    "",
    `共收錄 ${apps.length} 套開源軟體，整理自 [FinalStore](${base}/)。`,
    "",
  ];

  const byCategory = new Map<string, AppSummary[]>();
  for (const app of apps) {
    const label = categoryLabels[app.category] ?? app.category;
    const group = byCategory.get(label) ?? [];
    group.push(app);
    byCategory.set(label, group);
  }

  for (const [category, items] of byCategory) {
    lines.push(`## ${category}`, "");
    for (const app of items) {
      const platforms = app.platforms.map((p) => platformLabels[p]).join("、");
      lines.push(
        `- **[${app.name}](${base}/apps/${app.id}/)** — ${app.tagline}（${platforms} · ${starsText(app.stars)}）`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}
