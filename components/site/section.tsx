import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function Section({
  title,
  description,
  more,
  className,
  children,
}: {
  title: string;
  description?: string;
  more?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("page-x py-10 sm:py-14", className)}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="text-2xl font-extrabold sm:text-[28px]">{title}</h2>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        </div>
        {more && (
          <Link
            href={more.href}
            className="inline-flex min-h-11 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            {more.label}
            <ArrowRightIcon aria-hidden className="size-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="bg-market text-market-foreground">
      <div className="page-x py-9 sm:py-12">
        <h1 className="text-3xl leading-tight font-black sm:text-[44px]">{title}</h1>
        {children && <div className="mt-3 max-w-[62ch] text-[17px] leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}
