import type { StaticImageData } from "next/image";

import type { LocalizedText } from "@/i18n/config";

export interface Banner {
  id: string;
  /** Static import so Next.js knows the size (no layout shift) and can generate a blur placeholder. */
  image: StaticImageData;
  /** Describes the banner for screen readers and SEO. */
  alt: LocalizedText;
  /** Optional link: a section on the page ("#deals") or a full URL (opens in a new tab). */
  href?: string;
}

/**
 * Promo banners shown in the carousel under the hero, in this order.
 * To add one: put the image in `src/assets/banners/` (best at 2130×750 px — a 71:25 frame; other sizes are
 * center-cropped to it), import it, and add an entry.
 * With a single banner the carousel shows just that image, with no arrows or dots.
 */
export const banners: readonly Banner[] = [
  // None yet: the owner adds banners in /admin/content (or add built-in ones here).
];
