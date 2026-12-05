import { ArrowRight, ArrowUpRight } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";

import { ContactIcon } from "@/components/ui/contact-icon";
import { RobuxIcon } from "@/components/ui/robux-icon";
import { siteConfig } from "@/config/site";
import { localeHref } from "@/i18n/config";
import { getI18n } from "@/i18n/get-dictionary";
import { getContactChannels } from "@/lib/contact";
import { cn } from "@/lib/utils";
import { getNavItems } from "@/server/nav";
import { getSiteContent } from "@/server/site-content";

/** Menu keys shown under "Produk"; every other menu link goes under "Bantuan". */
const PRODUCT_KEYS = new Set(["robux", "gamepass", "shop", "deals"]);

/**
 * Footer, two parts:
 * 1. A centred call to action on a soft pink "sky" (drifting blurred clouds).
 * 2. A dark rounded panel: order lookup row, dashed rule, link columns, then a pink glow rising
 *    from the bottom with the store name set very large and the copyright line.
 */
export async function Footer() {
  const { locale, dict } = await getI18n();
  const t = dict.footer;
  const [{ contact }, navItems] = await Promise.all([getSiteContent(), getNavItems()]);
  const channels = getContactChannels(dict, contact);
  const productLinks = navItems.filter((item) => PRODUCT_KEYS.has(item.key));
  const helpLinks = navItems.filter((item) => !PRODUCT_KEYS.has(item.key));

  return (
    <footer className="relative isolate mt-10 overflow-hidden pb-3 sm:pb-4">
      <Sky />

      {/* 1. Call to action */}
      <section aria-labelledby="footer-cta-title" className="relative px-4 pt-24 pb-24 text-center sm:pt-32 sm:pb-28">
        {siteConfig.ui.showEyebrows ? (
          <p className="inline-flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-ink-700 uppercase">
            <span aria-hidden="true" className="text-lg font-light text-ink-300">
              (
            </span>
            {dict.cta.eyebrow}
            <span aria-hidden="true" className="text-lg font-light text-ink-300">
              )
            </span>
          </p>
        ) : null}
        <h2
          id="footer-cta-title"
          className={cn(
            "mx-auto max-w-3xl text-[2.25rem] leading-[1.05] text-balance text-ink-900 sm:text-5xl lg:text-6xl",
            siteConfig.ui.showEyebrows && "mt-5",
          )}
        >
          {dict.cta.title}
        </h2>
        <p className="mx-auto mt-5 max-w-md text-base text-pretty text-ink-500">{dict.cta.description}</p>
        <Link
          href={localeHref(locale, "/robux")}
          className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-coal px-6 text-sm font-semibold text-snow shadow-[0_14px_30px_-14px_rgb(34_22_28/0.7)] transition-[transform,background-color] duration-200 hover:-translate-y-px hover:bg-coal-700 active:translate-y-0 active:scale-[0.97] dark:bg-brand-400 dark:text-coal dark:hover:bg-brand-300"
        >
          <RobuxIcon className="size-4" aria-hidden="true" />
          {dict.cta.primary}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </section>

      {/* 2. Dark panel */}
      <div className="relative mx-3 overflow-hidden rounded-[2rem] bg-coal text-snow ring-1 ring-snow/10 sm:mx-4">
        <Glow />

        <div className="relative mx-auto max-w-7xl px-6 pt-12 sm:px-10 sm:pt-16">
          {/* Order lookup row — a plain GET form, so it works even before JavaScript loads. */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="max-w-sm text-[1.75rem] leading-[1.15] font-medium! tracking-tight! sm:text-3xl">
              {t.lookupTitle}
            </h2>
            <Form
              action={localeHref(locale, "/check-order")}
              className="flex w-full max-w-md items-center gap-2 rounded-full bg-snow p-1.5 pl-5 ring-4 ring-snow/15 focus-within:ring-brand-400/60"
            >
              <label htmlFor="footer-order-id" className="sr-only">
                {t.checkOrder.label}
              </label>
              <input
                id="footer-order-id"
                name="id"
                type="text"
                required
                maxLength={16}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder={t.checkOrder.placeholder}
                className="h-10 min-w-0 flex-1 bg-transparent font-mono text-sm tracking-wider text-coal uppercase outline-none placeholder:font-sans placeholder:tracking-normal placeholder:text-coal-700/60 placeholder:normal-case"
              />
              <button
                type="submit"
                className="h-11 shrink-0 rounded-full bg-coal px-5 text-sm font-semibold text-snow transition-colors hover:bg-brand-600"
              >
                {t.checkOrder.submit}
              </button>
            </Form>
          </div>

          <hr className="mt-12 border-0 border-t border-dashed border-snow/20" />

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-4">
            <FooterColumn title={t.products}>
              {productLinks.map((item) => (
                <li key={item.href}>
                  <Link href={localeHref(locale, item.href)} className={linkClass}>
                    {dict.nav.items[item.key]}
                  </Link>
                </li>
              ))}
            </FooterColumn>

            <FooterColumn title={t.help}>
              {helpLinks.map((item) => (
                <li key={item.href}>
                  <Link href={localeHref(locale, item.href)} className={linkClass}>
                    {dict.nav.items[item.key]}
                  </Link>
                </li>
              ))}
            </FooterColumn>

            <FooterColumn title={t.contact}>
              {channels.length > 0 ? (
                channels.map((channel) => (
                  <li key={channel.id}>
                    <a href={channel.href} target="_blank" rel="noopener noreferrer" className={cn(linkClass, "group")}>
                      <ContactIcon id={channel.id} className="size-4" />
                      {channel.title}
                      <ArrowUpRight
                        className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                      <span className="sr-only">{dict.contact.newTab}</span>
                    </a>
                  </li>
                ))
              ) : (
                <li className="text-snow/70">{t.hours}</li>
              )}
            </FooterColumn>

            <FooterColumn title={siteConfig.name}>
              <li className="max-w-xs text-snow/70">{t.description}</li>
              {channels.length > 0 ? <li className="text-snow/70">{t.hours}</li> : null}
            </FooterColumn>
          </div>
        </div>

        {/* The store name, very large, lit by the glow (decoration). */}
        <p
          aria-hidden="true"
          className="relative bg-linear-to-b from-snow/95 via-snow/70 to-snow/0 bg-clip-text pt-6 text-center text-[19vw] leading-[0.9] font-semibold tracking-[-0.06em] text-transparent select-none sm:pt-10"
        >
          ruinsblox
        </p>

        <p className="relative px-6 pt-4 pb-6 text-center text-xs font-medium text-coal-700 sm:px-10 sm:pt-6 sm:pb-8">
          © {siteConfig.name} · {t.rights}
        </p>
      </div>
    </footer>
  );
}

const linkClass =
  "inline-flex min-h-8 items-center gap-1.5 text-snow/90 transition-colors hover:text-brand-300 hover:underline hover:decoration-brand-400 hover:underline-offset-4";

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-medium tracking-[0.14em] text-snow/60 uppercase">{title}</h3>
      <ul className="mt-4 grid gap-1.5 text-sm">{children}</ul>
    </div>
  );
}

/** Soft pink sky behind the call to action: blurred clouds drifting slowly (decoration). */
function Sky() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-linear-to-b from-white via-brand-50 to-brand-100 dark:from-(--page-bg) dark:via-brand-50 dark:to-brand-100" />
      <span className="absolute top-[10%] -left-24 h-56 w-[28rem] animate-cloud rounded-full bg-white/90 blur-3xl dark:bg-brand-200/40" />
      <span className="absolute top-[30%] -left-10 h-40 w-72 animate-cloud rounded-full bg-white blur-2xl [animation-delay:-6s] dark:bg-brand-200/30" />
      <span className="absolute top-[6%] -right-24 h-64 w-[30rem] animate-cloud rounded-full bg-white/90 blur-3xl [animation-delay:-3s] [animation-direction:reverse] dark:bg-brand-200/40" />
      <span className="absolute top-[34%] -right-10 h-44 w-80 animate-cloud rounded-full bg-white blur-2xl [animation-delay:-9s] [animation-direction:reverse] dark:bg-brand-200/30" />
    </div>
  );
}

/** Pink light rising from the bottom of the dark panel, breathing slowly (decoration). */
function Glow() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[75%]">
      <div className="absolute inset-0 animate-glow bg-[radial-gradient(120%_90%_at_50%_100%,#fff3f7_0%,#ffcadb_18%,#f774a0_38%,rgb(207_47_105/0.35)_58%,transparent_78%)]" />
    </div>
  );
}
