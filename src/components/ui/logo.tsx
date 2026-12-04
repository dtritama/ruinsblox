import Image from "next/image";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import logoDark from "./logo-assets/ruinsblox-dark.png";
import logoLight from "./logo-assets/ruinsblox-light.png";

interface LogoProps {
  className?: string;
  /** Load right away (header / login), not lazily. */
  eager?: boolean;
  /** Rendered height in CSS pixels. */
  height?: number;
  /** Mark only (square), without the word. */
  markOnly?: boolean;
}

/**
 * RUINSBLOX logo (client's own, background removed): pink "R", black "UINS / BL X" with a blue
 * Roblox-style square as the "O" and a soft grey shadow. Dark mode swaps in a copy whose black
 * letters and shadow are flipped to white (`logo-assets/ruinsblox-dark.png`).
 */
export function Logo({ className, eager = false, height = 40, markOnly = false }: LogoProps) {
  if (markOnly) return <LogoMark size={height} className={className} />;
  const width = Math.round((height * logoLight.width) / logoLight.height);
  const shared = {
    width,
    height,
    loading: eager ? "eager" : "lazy",
    draggable: false,
    sizes: `${width}px`,
  } as const;
  return (
    <span
      role="img"
      aria-label={siteConfig.name}
      className={cn("inline-flex shrink-0 select-none", className)}
      style={{ width, height }}
    >
      <Image src={logoLight} alt="" {...shared} className="size-full dark:hidden" />
      <Image src={logoDark} alt="" {...shared} className="hidden size-full dark:block" />
    </span>
  );
}

/** Square mark (pink tile with an arch), used where only a small icon fits. */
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
