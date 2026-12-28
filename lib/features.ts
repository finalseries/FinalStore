import { getAllApps } from "@/lib/catalog";
import type { App } from "@/lib/catalog/types";

/** Picks for the home page. Each one needs a screenshot that looks good large and stays under about 700 KB. */
export interface Feature {
  app: App;
  shot: string;
  headline: string;
  color: string;
  dark: boolean;
}

const lead: Record<string, Pick<Feature, "headline" | "color" | "dark">> = {
  "godotengine/godot": { headline: "做出自己的遊戲", color: "#0e1a1c", dark: true },
  "laurent22/joplin": { headline: "筆記和待辦，\n手機電腦同步", color: "#dbe9fb", dark: false },
  "penpot/penpot": { headline: "設計介面，\n大家一起改", color: "#2b1d69", dark: true },
};

export const everyday = [
  "obsproject/obs-studio",
  "localsend/localsend",
  "keepassxreboot/keepassxc",
  "rustdesk/rustdesk",
  "blender/blender",
  "marktext/marktext",
];

const apps = new Map(getAllApps().map((app) => [app.id, app]));

const resolve = (list: typeof lead): Feature[] =>
  Object.entries(list).flatMap(([id, look]) => {
    const app = apps.get(id);
    const shot = app?.screenshots[0];
    return app && shot ? [{ app, shot, ...look }] : [];
  });

export const leadFeatures = resolve(lead);
