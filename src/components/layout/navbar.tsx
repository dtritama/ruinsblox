"use client";

import { AnimatePresence, m } from "motion/react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { localeHref } from "@/i18n/config";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types";
import { RobuxIcon } from "@/components/ui/robux-icon";

function useScrolled(threshold = 12) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  return scrolled;
}

/** Tracks which section is currently in the middle of the viewport. */
function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

export function Navbar({ items: navItems }: { items: readonly NavItem[] }) {
  // Home-page sections that the navbar highlights while scrolling.
  const sectionIds = useMemo(
    () => navItems.filter((item) => item.href.startsWith("#")).map((item) => item.href.slice(1)),
    [navItems],
  );
  const scrolled = useScrolled();
  const activeSection = useActiveSection(sectionIds);
  const [open, setOpen] = useState(false);
  const { locale, dict } = useI18n();
  const pathname = usePathname();
  const homePath = localeHref(locale);

  /** Section links are active while scrolling the home page; page links while on that page. */
  const isActive = (href: string) =>
    href.startsWith("#")
      ? pathname === homePath && activeSection === href.slice(1)
      : pathname.startsWith(localeHref(locale, href));

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Lock page scroll behind the full-screen mobile menu.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4">
      <div
        className={cn(
          "relative z-10 mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 rounded-full border pr-2 pl-4 transition-[background-color,border-color,box-shadow] duration-300 sm:pl-5",
          scrolled || open
            ? "border-brand-100 bg-white/85 shadow-[0_12px_40px_-18px_rgb(118_29_63/0.35)] backdrop-blur-xl"
            : "border-transparent bg-white/40 backdrop-blur-sm",
        )}
      >
        <Link href={homePath} aria-label={dict.nav.home} className="flex min-h-11 shrink-0 items-center">
          <Logo eager height={34} />
        </Link>

        <nav aria-label={dict.nav.main} className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={localeHref(locale, item.href)}
                    aria-current={active ? (item.href.startsWith("#") ? "true" : "page") : undefined}
                    className={cn(
                      "relative block rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200",
                      active ? "text-ink-900" : "text-ink-500 hover:text-ink-900",
                    )}
                  >
                    {dict.nav.items[item.key]}
                    {active ? (
                      <m.span
                        layoutId="nav-active-dot"
                        className="absolute bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-brand-500"
                      />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <LanguageSwitcher />
          <Link
            href={localeHref(locale, "/robux")}
            className={buttonVariants({ size: "md", className: "hidden sm:inline-flex" })}
          >
            <RobuxIcon tone="ink" className="size-4" aria-hidden="true" />
            {dict.nav.buyRobux}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? dict.nav.closeMenu : dict.nav.openMenu}
            className="grid size-11 place-items-center rounded-full bg-coal text-snow transition-colors hover:bg-coal-700 xl:hidden dark:bg-brand-400 dark:text-coal"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <m.nav
            id="mobile-nav"
            aria-label={dict.nav.mobile}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 overflow-y-auto bg-white/95 px-4 pt-24 pb-8 backdrop-blur-xl xl:hidden dark:bg-(--page-bg)/95"
          >
            <ul className="mx-auto grid max-w-xl">
              {navItems.map((item, index) => (
                <m.li
                  key={item.href}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * index, ease: [0.22, 1, 0.36, 1] }}
                  className="border-b border-brand-100"
                >
                  <Link
                    href={localeHref(locale, item.href)}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(item.href) && !item.href.startsWith("#") ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between py-3.5 font-display text-2xl text-ink-900 transition-colors hover:text-brand-600",
                      isActive(item.href) && "text-brand-600",
                    )}
                  >
                    {dict.nav.items[item.key]}
                    <span aria-hidden="true" className="font-sans text-xs text-ink-300 tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </Link>
                </m.li>
              ))}
            </ul>
            <div className="mx-auto mt-8 max-w-xl">
              <Link
                href={localeHref(locale, "/robux")}
                onClick={() => setOpen(false)}
                className={buttonVariants({ size: "lg", className: "w-full" })}
              >
                <RobuxIcon tone="ink" className="size-5" aria-hidden="true" />
                {dict.nav.buyRobux}
              </Link>
            </div>
          </m.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
