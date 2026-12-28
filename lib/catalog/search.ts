import type { AppSummary, Product, Tag } from "./types";

function normalize(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s._-]+/g, "");
}

/** Everyday spoken Chinese words mapped to catalog vocabulary (scored at 0.6x of direct query hits). */
const SYNONYMS: Record<string, string[]> = {
  剪片: ["剪輯", "影片編輯"],
  剪影片: ["剪輯", "影片編輯"],
  影片剪輯: ["剪輯", "影片編輯"],
  剪輯影片: ["剪輯", "影片編輯"],
  影片編輯: ["剪輯", "影片"],
  修圖: ["圖片編輯", "修圖", "影像"],
  改圖: ["圖片編輯", "修圖", "影像"],
  去背: ["移除背景", "背景", "去背"],
  看圖: ["看圖", "相簿", "圖片檢視"],
  錄螢幕: ["螢幕錄影", "錄影", "直播"],
  螢幕錄製: ["螢幕錄影", "錄影"],
  解壓縮: ["壓縮檔", "封存", "壓縮"],
  遠控: ["遠端桌面", "遠端控制", "遠端"],
  載片: ["下載"],
  抓片: ["下載"],
  看書: ["電子書", "閱讀", "epub"],
  聽歌: ["音樂播放", "音樂"],
  聽音樂: ["音樂播放", "音樂"],
  網盤: ["雲端硬碟", "檔案同步"],
};

interface Variant {
  term: string;
  weight: number;
}

function expandTerm(normalizedTerm: string): Variant[] {
  const out: Variant[] = [{ term: normalizedTerm, weight: 1 }];
  const seen = new Set([normalizedTerm]);
  for (const raw of SYNONYMS[normalizedTerm] ?? []) {
    const t = normalize(raw);
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push({ term: t, weight: 0.6 });
  }
  return out;
}

function scoreField(
  field: string,
  variants: readonly Variant[],
  exactWeight: number,
  prefixWeight: number,
  subWeight: number,
) {
  let best = 0;
  for (const { term, weight } of variants) {
    if (!term || !field.includes(term)) continue;
    const raw = field === term ? exactWeight : field.startsWith(term) ? prefixWeight : subWeight;
    best = Math.max(best, raw * weight);
  }
  return best;
}

export function searchProducts(products: Product[], query: string): Product[] {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return products;
  const expanded = terms.map(expandTerm);

  const scored: { product: Product; score: number }[] = [];
  for (const product of products) {
    const name = normalize(product.name);
    const slug = normalize(product.slug);
    const kind = normalize(product.kind);
    const aliases = product.aliases.map(normalize);

    let total = 0;
    let matchedAll = true;
    for (const variants of expanded) {
      const termScore = Math.max(
        scoreField(name, variants, 1000, 600, 320),
        scoreField(slug, variants, 900, 500, 260),
        ...aliases.map((a) => scoreField(a, variants, 850, 480, 260)),
        scoreField(kind, variants, 320, 240, 160),
      );
      if (termScore === 0) {
        matchedAll = false;
        break;
      }
      total += termScore;
    }
    if (matchedAll) {
      scored.push({ product, score: total + product.appIds.length * 4 });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || b.product.appIds.length - a.product.appIds.length)
    .map((s) => s.product);
}

export function searchApps(
  apps: AppSummary[],
  products: Product[],
  query: string,
  tags: Tag[] = [],
): AppSummary[] {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return apps;
  const expanded = terms.map(expandTerm);

  const productFields = new Map(
    products.map((p) => [
      p.slug,
      {
        names: [p.name, p.slug, ...p.aliases].map(normalize),
        kind: normalize(p.kind),
      },
    ]),
  );
  const tagLabels = new Map(tags.map(({ id, label }) => [id, normalize(label)]));

  const scored: { app: AppSummary; score: number }[] = [];

  for (const app of apps) {
    const name = normalize(app.name);
    const id = normalize(app.id);
    const repo = normalize(app.repo);
    const tagline = normalize(app.tagline);
    const lang = normalize(app.language ?? "");
    const appTags = app.tags.flatMap((t) => [normalize(t), tagLabels.get(t) ?? ""]).filter(Boolean);
    const replacedNames = app.alternativeTo.flatMap((slug) => productFields.get(slug)?.names ?? []);
    const replacedKinds = app.alternativeTo.map((slug) => productFields.get(slug)?.kind ?? "").filter(Boolean);

    let total = 0;
    let matchedAll = true;

    for (const variants of expanded) {
      // Exact replaced-product alias match (820) outranks incidental app-name prefix match (680),
      // so searching "Word" ranks LibreOffice above "Word Atlas", while exact app-name (1200) still wins.
      const s = Math.max(
        scoreField(name, variants, 1200, 680, 340),
        scoreField(id, variants, 1100, 500, 220),
        scoreField(repo, variants, 950, 500, 230),
        ...replacedNames.map((n) => scoreField(n, variants, 820, 420, 240)),
        ...appTags.map((t) => scoreField(t, variants, 360, 240, 150)),
        ...replacedKinds.map((k) => scoreField(k, variants, 260, 180, 130)),
        scoreField(tagline, variants, 280, 210, 150),
        scoreField(lang, variants, 220, 140, 80),
      );
      if (s === 0) {
        matchedAll = false;
        break;
      }
      total += s;
    }

    if (matchedAll) {
      const distinctSources = new Set(app.sources.map((s) => s.source)).size;
      const popularity = distinctSources * 18 + Math.log10(Math.max(10, app.stars)) * 16;
      scored.push({ app, score: total + popularity });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || b.app.stars - a.app.stars)
    .map((s) => s.app);
}
