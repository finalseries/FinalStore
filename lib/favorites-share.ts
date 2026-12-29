import type { AppSummary, Lang } from "@/lib/catalog/types";
import { i18n, localePath, plural } from "@/lib/i18n";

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

export function buildFavoritesMarkdown(lang: Lang, apps: readonly AppSummary[], siteOrigin: string): string {
  const { t, L } = i18n(lang);
  const base = siteOrigin.replace(/\/$/, "");
  const home = `${base}${localePath(lang, "/")}`;
  const lines: string[] = [
    t("# My open-source apps", "# 我的開源軟體裝機清單"),
    "",
    t(
      `${plural(apps.length, "app")} from [FinalStore](${home}).`,
      `共收錄 ${apps.length} 套開源軟體，整理自 [FinalStore](${home})。`,
    ),
    "",
  ];

  const byCategory = new Map<string, AppSummary[]>();
  for (const app of apps) {
    const label = L.category[app.category];
    const group = byCategory.get(label) ?? [];
    group.push(app);
    byCategory.set(label, group);
  }

  for (const [category, items] of byCategory) {
    lines.push(`## ${category}`, "");
    for (const app of items) {
      const platforms = L.list(app.platforms.map((p) => L.platform[p]));
      lines.push(
        t(
          `- **[${app.name}](${home}apps/${app.id}/)**: ${app.tagline} (${platforms} · ${L.stars(app.stars)})`,
          `- **[${app.name}](${home}apps/${app.id}/)** — ${app.tagline}（${platforms} · ${L.stars(app.stars)}）`,
        ),
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}
