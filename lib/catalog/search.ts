import type { AppSummary, Product, Tag } from "./types";

const HAN = /\p{Script=Han}/u;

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

/** The same for English. Endings such as "editing" and "notes" are handled by `stem`. */
const ENGLISH_SYNONYMS: Record<string, string[]> = {
  photo: ["image", "picture"],
  photos: ["image", "picture"],
  picture: ["image", "photo"],
  pictures: ["image", "photo"],
  editor: ["edit"],
  movie: ["video", "film"],
  movies: ["video", "film"],
  music: ["audio", "song"],
  song: ["music", "audio"],
  songs: ["music", "audio"],
  recorder: ["record"],
  converter: ["convert"],
  downloader: ["download"],
  player: ["play"],
  screenshot: ["screen capture"],
  screenshots: ["screen capture"],
  unzip: ["archive", "extract", "compress"],
  zip: ["archive", "compress"],
  vpn: ["wireguard", "private network", "proxy", "tunnel"],
  torrent: ["bittorrent"],
  torrents: ["bittorrent"],
  chat: ["messag"],
  messenger: ["messag", "chat"],
  email: ["mail"],
  ebook: ["epub", "book"],
  ebooks: ["epub", "book"],
  todo: ["task"],
  todos: ["task"],
  backup: ["back up"],
  drawing: ["draw", "paint"],
  paint: ["draw"],
  budget: ["finance", "expense"],
  money: ["finance", "budget", "expense"],
  spreadsheet: ["excel"],
  slides: ["presentation"],
  presentation: ["slide"],
  drive: ["cloud storage"],
  transcribe: ["speech", "subtitle"],
  subtitles: ["caption"],
  adblock: ["block ads", "ad block"],
};

/** Words that say nothing about the app, as in "free alternative to Photoshop". */
const FILLER = new Set(
  "a an and app apps application alternative alternatives best by for free from in like my of on open opensource or program replace replacement software source the to tool tools with".split(" "),
);

/** Text split for matching. Latin words match from their start, so "word" does not find "password". */
interface Field {
  flat: string;
  words: string[];
}

function field(text: string): Field {
  const words = text
    .normalize("NFKC")
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter(Boolean);
  return { flat: normalize(text), words };
}

const stem = (word: string) => {
  const short = word.replace(/(?:ing|s)$/, "");
  return short.length >= 4 ? short : word;
};

function parse(query: string): Variant[][] {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const useful = terms.filter((term) => !FILLER.has(term));
  return (useful.length > 0 ? useful : terms).map(expandTerm);
}

/** Splits Chinese words such as 影片下載 into 影片 and 下載, for when the whole phrase finds nothing. */
function splitHan(query: string) {
  const pairs = query.replace(/\p{Script=Han}{4,}/gu, (run) =>
    run.length % 2 === 0 ? ` ${run.match(/../gu)!.join(" ")} ` : run,
  );
  return pairs === query ? null : pairs;
}

interface Variant {
  term: string;
  weight: number;
}

function expandTerm(normalizedTerm: string): Variant[] {
  const out: Variant[] = [{ term: normalizedTerm, weight: 1 }];
  const seen = new Set([normalizedTerm]);
  const add = (t: string, weight: number) => {
    if (!t || seen.has(t)) return;
    seen.add(t);
    out.push({ term: t, weight });
  };
  if (!HAN.test(normalizedTerm)) add(stem(normalizedTerm), 0.9);
  const similar = new Map(Object.entries({ ...SYNONYMS, ...ENGLISH_SYNONYMS })).get(normalizedTerm) ?? [];
  for (const raw of similar) add(normalize(raw), 0.6);
  return out;
}

function scoreField(
  { flat, words }: Field,
  variants: readonly Variant[],
  exactWeight: number,
  prefixWeight: number,
  subWeight: number,
  /** Names may also match in the middle of a word, for a much lower score. */
  loose = false,
) {
  let best = 0;
  for (const { term, weight } of variants) {
    if (!term || !flat.includes(term)) continue;
    let raw = 0;
    if (flat === term) raw = exactWeight;
    else if (flat.startsWith(term)) raw = prefixWeight;
    else if (HAN.test(term) || words.some((w, i) => w.startsWith(term) || words.slice(i, i + 4).join("").startsWith(term)))
      raw = subWeight;
    else if (loose && term.length >= 3) raw = subWeight * 0.3;
    best = Math.max(best, raw * weight);
  }
  return best;
}

export function searchProducts(products: Product[], query: string): Product[] {
  const found = findProducts(products, query);
  const split = found.length === 0 && splitHan(query);
  return split ? findProducts(products, split) : found;
}

function findProducts(products: Product[], query: string): Product[] {
  const expanded = parse(query);
  if (!expanded.length) return products;

  const scored: { product: Product; score: number }[] = [];
  for (const product of products) {
    const name = field(product.name);
    const slug = field(product.slug);
    const kind = field(product.kind);
    const aliases = product.aliases.map(field);

    let total = 0;
    let matchedAll = true;
    for (const variants of expanded) {
      const termScore = Math.max(
        scoreField(name, variants, 1000, 600, 320, true),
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
  const found = findApps(apps, products, query, tags);
  const split = found.length === 0 && splitHan(query);
  return split ? findApps(apps, products, split, tags) : found;
}

function findApps(apps: AppSummary[], products: Product[], query: string, tags: Tag[]): AppSummary[] {
  const expanded = parse(query);
  if (!expanded.length) return apps;
  const whole = expanded.map(([first]) => first.term).join("");

  const productFields = new Map(
    products.map((p) => [
      p.slug,
      {
        names: [p.name, p.slug, ...p.aliases].map(field),
        kind: field(p.kind),
      },
    ]),
  );
  const tagLabels = new Map(tags.map(({ id, label }) => [id, field(label)]));

  const scored: { app: AppSummary; score: number }[] = [];

  for (const app of apps) {
    const name = field(app.name);
    const id = field(app.id);
    const repo = field(app.repo);
    const tagline = field(app.tagline);
    const lang = field(app.language ?? "");
    const appTags = app.tags.flatMap((t) => [field(t), tagLabels.get(t) ?? []].flat());
    const replacedNames = app.alternativeTo.flatMap((slug) => productFields.get(slug)?.names ?? []);
    const replacedKinds = app.alternativeTo.flatMap((slug) => productFields.get(slug)?.kind ?? []);

    let total = 0;
    let matchedAll = true;

    for (const variants of expanded) {
      // Exact replaced-product alias match (820) outranks incidental app-name prefix match (680),
      // so searching "Word" ranks LibreOffice above "Word Atlas", while exact app-name (1200) still wins.
      const s = Math.max(
        scoreField(name, variants, 1200, 680, 340, true),
        scoreField(id, variants, 1100, 500, 220),
        scoreField(repo, variants, 950, 500, 230, true),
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
      // "remote desktop" as a phrase says more than an app that has both words in different places.
      const phrase =
        expanded.length > 1 && [name, tagline, ...appTags, ...replacedKinds].some((f) => f.flat.includes(whole)) ? 700 : 0;
      scored.push({ app, score: total + popularity + phrase });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || b.app.stars - a.app.stars)
    .map((s) => s.app);
}
