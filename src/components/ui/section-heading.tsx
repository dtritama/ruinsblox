import type { ReactNode } from "react";

import { Reveal } from "@/components/ui/reveal";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  /** Label colour: pink (brand) or peach (accent). */
  accent?: "green" | "pink";
  className?: string;
  id?: string;
  /** Use "h1" when the heading is the page title (e.g. on sub-pages). */
  as?: "h1" | "h2";
}

/**
 * Section title: a small label with a short rule, then a large Poppins heading. Left-aligned by
 * default (editorial look); `align="center"` for narrow sections.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  accent = "green",
  className,
  id,
  as: Heading = "h2",
}: SectionHeadingProps) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {siteConfig.ui.showEyebrows ? (
        <p
          className={cn(
            "inline-flex items-center gap-3 text-xs font-semibold tracking-[0.2em] uppercase",
            accent === "pink" ? "text-blush-700" : "text-brand-700",
          )}
        >
          <span aria-hidden="true" className="h-px w-8 bg-current" />
          {eyebrow}
        </p>
      ) : null}
      <Heading
        id={id}
        className={cn(
          "font-display text-[2.15rem] leading-[1.08] text-balance text-ink-900 sm:text-[2.75rem] lg:text-[3.25rem]",
          siteConfig.ui.showEyebrows && "mt-4",
        )}
      >
        {title}
      </Heading>
      {description ? <p className="mt-4 text-base text-pretty text-ink-500 sm:text-lg">{description}</p> : null}
    </Reveal>
  );
}
