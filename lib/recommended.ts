import type { AppSummary, SourceId } from "@/lib/catalog/types";

/** Different places that recommended the app. Several issues of one magazine count once. */
export const sourceCount = (app: AppSummary) => new Set<SourceId>(app.sources.map((s) => s.source)).size;

export const byRecommended = (a: AppSummary, b: AppSummary) =>
  sourceCount(b) - sourceCount(a) || b.sources.length - a.sources.length || b.stars - a.stars;
