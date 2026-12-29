import { ExternalLinkIcon } from "lucide-react";

import type { Lang } from "@/lib/catalog/types";
import { elsewhere } from "@/lib/site";

/** Other places to find software. */
export function Elsewhere({ lang }: { lang: Lang }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
      {elsewhere[lang].map((s) => (
        <li key={s.url}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-full items-start justify-between gap-3 rounded-xl bg-muted p-4 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring sm:px-5"
          >
            <span>
              <span className="block font-bold sm:text-[17px]">{s.name}</span>
              <span className="mt-0.5 block text-[15px] leading-snug text-muted-foreground">{s.note}</span>
            </span>
            <ExternalLinkIcon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
          </a>
        </li>
      ))}
    </ul>
  );
}
