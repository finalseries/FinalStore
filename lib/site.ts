export const site = {
  name: "FinalStore",
  title: "FinalStore：找到能取代付費軟體的開源軟體",
  description:
    "用繁體中文找開源軟體：看它能取代哪個付費軟體、誰推薦過，並直接從 GitHub 下載原作者發布的檔案。",
  repo: "https://github.com/finalseries/FinalStore",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export const nav = [
  { href: "/alternatives/", label: "找替代品" },
  { href: "/apps/", label: "全部軟體" },
  { href: "/self-hosted/", label: "自架服務" },
  { href: "/about/", label: "關於" },
] as const;
