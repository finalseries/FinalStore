import { getAllApps } from "@/lib/catalog";
import type { App, Lang } from "@/lib/catalog/types";

/** Picks for the home page. Each one needs a screenshot that looks good large and stays under about 700 KB. */
export interface Feature {
  app: App;
  shot: string;
  headline: string;
  color: string;
  dark: boolean;
}

const lead: Record<string, { headline: Record<Lang, string>; color: string; dark: boolean }> = {
  "godotengine/godot": { headline: { en: "Make your own game", zh: "做出自己的遊戲" }, color: "#0e1a1c", dark: true },
  "laurent22/joplin": { headline: { en: "Notes on\nevery device", zh: "筆記和待辦，\n手機電腦同步" }, color: "#dbe9fb", dark: false },
  "penpot/penpot": { headline: { en: "Design screens\ntogether", zh: "設計介面，\n大家一起改" }, color: "#2b1d69", dark: true },
};

export const everyday = [
  "obsproject/obs-studio",
  "localsend/localsend",
  "keepassxreboot/keepassxc",
  "rustdesk/rustdesk",
  "blender/blender",
  "marktext/marktext",
];

export function leadFeatures(lang: Lang): Feature[] {
  const apps = new Map(getAllApps(lang).map((app) => [app.id, app]));
  return Object.entries(lead).flatMap(([id, { headline, color, dark }]) => {
    const app = apps.get(id);
    const shot = app?.screenshots[0];
    return app && shot ? [{ app, shot, headline: headline[lang], color, dark }] : [];
  });
}
