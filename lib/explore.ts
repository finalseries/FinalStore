import type { AppSummary, CategoryId, PlatformId } from "@/lib/catalog/types";

export interface Filters {
  category: CategoryId | null;
  platform: PlatformId | null;
}

/**
 * The path taken so far, plus the app that comes next, chosen early so its picture can load.
 * `at` equals `trail.length` once nothing new is left.
 */
export interface Walk {
  trail: string[];
  at: number;
  filters: Filters;
  /** Every app already shown, also on earlier visits. */
  seen: ReadonlySet<string>;
  /** Which way the last step went, for the animation. */
  direction: 1 | -1;
}

export type Step =
  | { type: "next" }
  | { type: "previous" }
  | { type: "filter"; filters: Filters }
  /** Show the apps that match the filters once more. */
  | { type: "restart" };

export interface Pool {
  apps: AppSummary[];
  hasPicture: (id: string) => boolean;
  random?: () => number;
}

/** Apps with a screenshot come up more often, because they say more at a glance. */
const PICTURE_SHARE = 0.75;

export const matches = (app: AppSummary, { category, platform }: Filters) =>
  (!category || app.category === category) && (!platform || app.platforms.includes(platform));

export const matching = (apps: AppSummary[], filters: Filters) => apps.filter((app) => matches(app, filters));

function pick(pool: Pool, walk: Walk): string | null {
  const random = pool.random ?? Math.random;
  const current = walk.trail.at(-1);
  const unseen = matching(pool.apps, walk.filters)
    .map((app) => app.id)
    .filter((id) => !walk.seen.has(id));
  // Right after a restart the current app counts as unseen too. Repeat it only when it is the sole match.
  const left = unseen.length > 1 ? unseen.filter((id) => id !== current) : unseen;
  const pictured = left.filter(pool.hasPicture);
  const plain = left.filter((id) => !pool.hasPicture(id));
  const from = plain.length === 0 || (pictured.length > 0 && random() < PICTURE_SHARE) ? pictured : plain;
  return from[Math.floor(random() * from.length)] ?? null;
}

/** Marks the current app as seen and makes sure the one after it is chosen. */
function settle(pool: Pool, walk: Walk): Walk {
  let { trail, seen } = walk;
  const add = () => {
    const id = pick(pool, { ...walk, trail, seen });
    if (id) trail = [...trail, id];
  };
  if (walk.at >= trail.length) add();
  const current = trail[walk.at];
  if (current && !seen.has(current)) seen = new Set(seen).add(current);
  if (current && walk.at === trail.length - 1) add();
  return { ...walk, trail, seen };
}

export function walkReducer(pool: Pool, walk: Walk, step: Step): Walk {
  switch (step.type) {
    case "next":
      return walk.at >= walk.trail.length ? walk : settle(pool, { ...walk, at: walk.at + 1, direction: 1 });
    case "previous":
      return walk.at === 0 ? walk : { ...walk, at: walk.at - 1, direction: -1 };
    case "filter": {
      const trail = walk.trail.slice(0, walk.at + 1);
      const current = pool.apps.find((app) => app.id === walk.trail[walk.at]);
      const stay = current && matches(current, step.filters);
      return settle(pool, {
        ...walk,
        trail,
        filters: step.filters,
        at: stay ? walk.at : trail.length,
        direction: 1,
      });
    }
    case "restart": {
      const again = new Set(matching(pool.apps, walk.filters).map((app) => app.id));
      const seen = new Set([...walk.seen].filter((id) => !again.has(id)));
      return settle(pool, { ...walk, seen, direction: 1 });
    }
  }
}

export interface Saved {
  trail: string[];
  at: number;
  filters: Filters;
}

/** Continues an earlier walk when it is still valid. `wanted` is the app named in the address. */
export function startWalk(
  pool: Pool,
  { saved, seen, wanted, filters }: { saved: Saved | null; seen: string[]; wanted: string | null; filters?: Filters },
): Walk {
  const known = new Set(pool.apps.map((app) => app.id));
  const usable =
    saved !== null &&
    saved.trail.every((id) => known.has(id)) &&
    Number.isInteger(saved.at) &&
    saved.at >= 0 &&
    saved.at <= saved.trail.length;
  let walk: Walk = {
    trail: usable ? saved.trail : [],
    at: usable ? saved.at : 0,
    filters: filters ?? (usable ? saved.filters : { category: null, platform: null }),
    seen: new Set(seen.filter((id) => known.has(id))),
    direction: 1,
  };
  if (wanted && known.has(wanted) && walk.trail[walk.at] !== wanted) {
    const trail = [...walk.trail.slice(0, walk.at + 1), wanted];
    walk = { ...walk, trail, at: trail.length - 1 };
  }
  return settle(pool, walk);
}
