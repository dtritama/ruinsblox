import { BadgePercent, Check, Headphones, ShieldCheck, Zap, type LucideIcon } from "lucide-react";

import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { Stagger, StaggerItem } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { waysToPay } from "@/lib/ways-to-pay";
import { getPaymentOptions } from "@/server/payment-methods";
import { getI18n } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

/** Icons in the same order as `dict.features.items`. */
const ICONS: readonly LucideIcon[] = [ShieldCheck, BadgePercent, Zap, Headphones];

/**
 * "Why us": heading on the left, the short line on the right; the four reasons as open columns
 * split by hairlines (numbered, pink icon, no cards); then one pink strip with the safety checks
 * and the number of ways to pay.
 */
export async function Features() {
  const { dict } = await getI18n();
  const ways = siteConfig.ui.showWhyStrip ? waysToPay(await getPaymentOptions()) : [];
  const t = dict.features;

  return (
    <section id="why" aria-labelledby="why-title" className="py-14 lg:py-20">
      <Container>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <SectionHeading
            id="why-title"
            eyebrow={t.eyebrow}
            title={
              <>
                {t.titleStart} <span className="text-highlight">{t.titleHighlight}</span>
              </>
            }
          />
          <p className="max-w-sm text-base text-pretty text-ink-500 lg:justify-self-end lg:pb-2 lg:text-lg">
            {t.description}
          </p>
        </div>

        <Stagger className="mt-12 grid border-t border-brand-100 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
          {t.items.map((feature, index) => {
            const Icon = ICONS[index] ?? ShieldCheck;
            return (
              <StaggerItem
                key={index}
                className={cn(
                  "group border-b border-brand-100 py-6 sm:px-6 sm:py-8 lg:border-b-0 lg:py-10",
                  // Hairlines between columns only.
                  index % 2 === 1 && "sm:border-l",
                  index % 2 === 0 && "sm:pl-0",
                  "lg:border-l lg:pl-6 lg:first:border-l-0 lg:first:pl-0",
                  index === t.items.length - 1 && "lg:pr-0",
                )}
              >
                <div className="flex items-center justify-between">
                  <Icon
                    className="size-7 text-brand-500 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-ink-300 tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-bold text-ink-900 sm:mt-8 lg:mt-12">{feature.title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-500 sm:text-base">{feature.description}</p>
              </StaggerItem>
            );
          })}
        </Stagger>

        {/* Safety checks + ways to pay: one compact pink bar (a pill on desktop). */}
        {siteConfig.ui.showWhyStrip ? (
          <div className="mt-6 flex flex-col gap-4 rounded-3xl bg-brand-400 p-4 text-coal sm:p-5 lg:mt-10 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:rounded-full lg:py-3 lg:pr-7 lg:pl-3">
            <ul className="flex flex-wrap gap-2">
              {t.checklist.map((item, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 rounded-full bg-snow/45 py-1.5 pr-4 pl-1.5 text-sm font-semibold"
                >
                  <Check className="size-6 shrink-0 rounded-full bg-coal p-1.5 text-snow" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="flex shrink-0 items-center gap-3 px-1.5 lg:px-0">
              <span className="text-3xl leading-none font-bold tracking-[-0.04em] tabular-nums">{ways.length}</span>
              <span className="max-w-64 text-sm leading-tight">
                <span className="block font-semibold">{t.waysToPay}</span>
                <span className="text-coal/75">{t.waysToPayDescription}</span>
              </span>
            </p>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
