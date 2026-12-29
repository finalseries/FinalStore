import { Link } from "@/components/site/lang";
import { ArrowRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function Section({
  id,
  title,
  icon,
  description,
  more,
  className,
  children,
}: {
  id?: string;
  title: string;
  icon?: React.ReactNode;
  description?: string;
  more?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("page-x py-7 sm:py-9", className)}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="flex items-center gap-2.5 text-2xl font-extrabold sm:text-[26px]">
            {icon}
            {title}
          </h2>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        </div>
        {more && (
          <Link
            href={more.href}
            className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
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
    <div className="page-x pt-6 pb-2 sm:pt-10">
      <h1 className="text-[32px] leading-tight font-extrabold sm:text-[40px]">{title}</h1>
      {children && (
        <div className="mt-2 max-w-[64ch] text-[17px] leading-relaxed text-muted-foreground">{children}</div>
      )}
    </div>
  );
}
