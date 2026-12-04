import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  /** Kept for API compatibility with image logos (the SVG needs no loading hint). */
  eager?: boolean;
  /** Rendered height in CSS pixels. */
  height?: number;
  /** Mark only (square), without the word. */
  markOnly?: boolean;
}

/**
 * RUINSBLOX logo: a pink tile with an arch (the "ruin") and one loose block, plus the wordmark.
 * Placeholder until the client sends a final logo — swap this component, every page follows.
 */
export function Logo({ className, height = 40, markOnly = false }: LogoProps) {
  return (
    <span
      role="img"
      aria-label={siteConfig.name}
      className={cn("inline-flex shrink-0 items-center select-none", className)}
      style={{ height, gap: Math.round(height * 0.22) }}
    >
      <LogoMark size={height} />
      {markOnly ? null : (
        <span
          aria-hidden="true"
          className="leading-none font-extrabold tracking-[-0.03em] text-ink-900"
          style={{ fontSize: Math.round(height * 0.46) }}
        >
          RUINS<span className="text-brand-500">BLOX</span>
        </span>
      )}
    </span>
  );
}

export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="40" height="40" rx="11" fill="#f774a0" />
      <path d="M11 31V19.5a9 9 0 0 1 18 0V31h-5V19.5a4 4 0 0 0-8 0V31Z" fill="#22161c" />
      <rect x="27.5" y="6.5" width="6" height="6" rx="1.5" fill="#ffffff" />
      <rect x="8" y="31" width="24" height="3" rx="1.5" fill="#22161c" />
    </svg>
  );
}
