import type { Lang } from "@/lib/catalog/types";

export const site = {
  name: "FinalStore",
  title: {
    en: "FinalStore: open-source alternatives to paid software",
    zh: "FinalStore：找到能取代付費軟體的開源軟體",
  },
  description: {
    en: "Find open-source software you can use instead of paid apps. See what each one replaces and who recommends it, then download it straight from GitHub.",
    zh: "用繁體中文找開源軟體：看它能取代哪個付費軟體、誰推薦過，並直接從 GitHub 下載原作者發布的檔案。",
  },
  repo: "https://github.com/finalseries/FinalStore",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** The site whose accounts can sign in here. Off unless the build sets it, so copies never use someone else's. */
  accountUrl: process.env.NEXT_PUBLIC_ACCOUNT_URL?.replace(/\/+$/, "") || null,
} as const;

export const nav = [
  { href: "/alternatives/", label: { en: "Alternatives", zh: "找替代品" } },
  { href: "/explore/", label: { en: "Explore", zh: "探索" } },
  { href: "/apps/", label: { en: "All apps", zh: "全部軟體" } },
  { href: "/rank/", label: { en: "Rankings", zh: "排行榜" } },
  { href: "/self-hosted/", label: { en: "Self-hosted", zh: "自架服務" } },
  { href: "/tags/", label: { en: "Tags", zh: "標籤" } },
] as const;

export const moreNav = [
  { href: "/favorites/", label: { en: "Favorites", zh: "我的收藏" } },
  ...(site.accountUrl ? [{ href: "/account/", label: { en: "Account", zh: "帳號" } } as const] : []),
  { href: "/submit/", label: { en: "Suggest an app", zh: "推薦軟體" } },
  { href: "/about/", label: { en: "About", zh: "關於" } },
] as const;

const issue = (template: string) => `${site.repo}/issues/new?template=${template}.yml`;
export const submitUrl: Record<Lang, string> = { en: issue("submit-app"), zh: issue("submit-app-zh") };
export const reportUrl: Record<Lang, string> = { en: issue("report-problem"), zh: issue("report-problem-zh") };

interface Place {
  name: string;
  note: string;
  url: string;
}

/** Good places to keep looking. Sites that offer no open data are only linked, not copied. */
export const elsewhere: Record<Lang, Place[]> = {
  en: [
    { name: "OpenAlternative", note: "Open-source alternatives to online subscriptions", url: "https://openalternative.co/" },
    { name: "selfh.st", note: "Self-hosted software directory and weekly news", url: "https://selfh.st/" },
    { name: "Awesome Selfhosted", note: "The long list of services to run yourself", url: "https://awesome-selfhosted.net/" },
    { name: "LibHunt", note: "Compares similar projects by how often people mention them", url: "https://www.libhunt.com/" },
    { name: "GitHub Trending", note: "GitHub's own list of popular projects", url: "https://github.com/trending" },
    { name: "Trendshift", note: "Which projects are rising each day", url: "https://trendshift.io/" },
    { name: "HelloGitHub", note: "Monthly picks of interesting projects, in Chinese", url: "https://hellogithub.com/" },
    { name: "Ruan Yifeng's Weekly", note: "Useful tools every Friday, in Chinese", url: "https://www.ruanyifeng.com/blog/weekly/" },
  ],
  zh: [
    { name: "HelloGitHub", note: "中文月刊，介紹有趣的開源專案", url: "https://hellogithub.com/" },
    { name: "阮一峰週刊", note: "每週五出刊，常介紹好用的工具", url: "https://www.ruanyifeng.com/blog/weekly/" },
    { name: "Trendshift", note: "每天哪些專案正在竄紅", url: "https://trendshift.io/" },
    { name: "GitHub Trending", note: "GitHub 官方的熱門榜", url: "https://github.com/trending" },
    { name: "OpenAlternative", note: "線上訂閱服務的開源替代品", url: "https://openalternative.co/" },
    { name: "LibHunt", note: "依社群討論度比較同類專案", url: "https://www.libhunt.com/" },
    { name: "selfh.st", note: "自架軟體目錄和每週消息", url: "https://selfh.st/" },
    { name: "hiwiki 開源軟體指南", note: "中文逐項比較開源軟體", url: "https://hiwiki.org/zh/" },
  ],
};
