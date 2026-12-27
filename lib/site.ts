export const site = {
  name: "FinalStore",
  title: "FinalStore：找到能取代付費軟體的開源軟體",
  description: "用繁體中文找開源軟體：看它能取代哪個付費軟體、誰推薦過，並直接從 GitHub 下載原作者發布的檔案。",
  repo: "https://github.com/finalseries/FinalStore",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export const nav = [
  { href: "/alternatives/", label: "找替代品" },
  { href: "/explore/", label: "探索" },
  { href: "/apps/", label: "全部軟體" },
  { href: "/rank/", label: "排行榜" },
  { href: "/self-hosted/", label: "自架服務" },
  { href: "/tags/", label: "標籤" },
] as const;

export const moreNav = [
  { href: "/favorites/", label: "我的收藏" },
  { href: "/submit/", label: "推薦軟體" },
  { href: "/about/", label: "關於" },
] as const;

export const submitUrl = `${site.repo}/issues/new?template=submit-app.yml`;
export const reportUrl = `${site.repo}/issues/new?template=report-problem.yml`;

/** Good places to keep looking. Sites that offer no open data are only linked, not copied. */
export const elsewhere = [
  { name: "HelloGitHub", note: "中文月刊，介紹有趣的開源專案", url: "https://hellogithub.com/" },
  { name: "阮一峰週刊", note: "每週五出刊，常介紹好用的工具", url: "https://www.ruanyifeng.com/blog/weekly/" },
  { name: "Trendshift", note: "每天哪些專案正在竄紅", url: "https://trendshift.io/" },
  { name: "GitHub Trending", note: "GitHub 官方的熱門榜", url: "https://github.com/trending" },
  { name: "OpenAlternative", note: "線上訂閱服務的開源替代品", url: "https://openalternative.co/" },
  { name: "LibHunt", note: "依社群討論度比較同類專案", url: "https://www.libhunt.com/" },
  { name: "selfh.st", note: "自架軟體目錄和每週消息", url: "https://selfh.st/" },
  { name: "hiwiki 開源軟體指南", note: "中文逐項比較開源軟體", url: "https://hiwiki.org/zh/" },
] as const;
