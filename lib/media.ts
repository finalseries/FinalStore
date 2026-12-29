import type { App } from "@/lib/catalog/types";

export type Example = NonNullable<App["example"]>;

/** YouTube videos need their player page, other videos play directly. */
export function youtubeId(url: string) {
  return url.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)?.[1] ?? null;
}

/** Pictures first, with the video second so that it is visible without scrolling. */
export function galleryItems(screenshots: readonly string[], video?: string) {
  const images = screenshots.map((src) => ({ kind: "image" as const, src }));
  return video ? [...images.slice(0, 1), { kind: "video" as const, src: video }, ...images.slice(1)] : images;
}
