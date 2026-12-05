import type { NavItem } from "@/types";

/**
 * Language-independent brand info. Translatable copy lives in `src/i18n/dictionaries`.
 * Contact channels are used by the FAQ section and the footer.
 */
export const siteConfig = {
  name: "RUINSBLOX",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  themeColor: "#f472a8",
  /** Show/hide switches for small UI pieces (texts stay in the dictionaries). */
  ui: {
    /** Small label pill above each section title (e.g. "TOP UP ROBUX"). */
    showEyebrows: false,
    /** "Beli Robux" / "Lihat item" buttons under the hero text. */
    showHeroButtons: true,
    /** Pink bar under "why us" (safety checks + number of ways to pay). Hidden by request. */
    showWhyStrip: false,
  },
  /**
   * Default support contacts from the client (the owner can change them at /admin/content).
   * An empty channel is hidden everywhere.
   */
  contact: {
    discord: {
      url: "https://discord.gg/GxdappXmF",
    },
    whatsapp: {
      /** International format without "+" (used by wa.me), e.g. "6281234567890". */
      number: "6285196212018",
    },
    whatsappGroup: {
      url: "https://chat.whatsapp.com/BWkHO56qbr1BViQ5L7DUI5",
    },
  },
} as const;

export const navItems: readonly NavItem[] = [
  { key: "robux", href: "/robux" },
  { key: "robloxPlus", href: "/roblox-plus" },
  { key: "gamepass", href: "/gamepass" },
  { key: "shop", href: "#shop" },
  { key: "deals", href: "#deals" },
  { key: "leaderboard", href: "#leaderboard" },
  { key: "reviews", href: "#reviews" },
  { key: "faq", href: "#faq" },
  { key: "checkOrder", href: "/check-order" },
];
