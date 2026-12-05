"use client";

import { m } from "motion/react";
import { ArrowRight, BadgeCheck, Zap } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { RobuxIcon } from "@/components/ui/robux-icon";
import { StoreClosedNotice } from "@/components/ui/store-closed-notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { useStoreSettings } from "@/components/providers/settings-provider";
import { robuxConfig } from "@/data/robux";
import { localeHref } from "@/i18n/config";
import { formatIDR, formatNumber, interpolate } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";
import {
  calculateRobuxPrice,
  getRobuxMaxAmount,
  getRobuxMethod,
  getRobuxOrderMax,
  getRobuxTier,
  isRobuxOutOfStock,
} from "@/lib/robux-pricing";
import { cn } from "@/lib/utils";

/** The home-page section promotes Robux via Send Username (USN); the full panel lives on /robux. */
const METHOD = "send-username";
const LIMITS = getRobuxMethod(METHOD).limits;
/** Only amounts one Send Username order can have (its daily limit). */
const presets: readonly number[] = robuxConfig.presets.filter((amount) => amount <= getRobuxMaxAmount(METHOD));
const DEFAULT_INDEX = Math.max(0, presets.indexOf(robuxConfig.defaultAmount));

/** Link into the Robux page with the amount (and method) already picked. */
function robuxPageHref(locale: Parameters<typeof localeHref>[0], amount?: number, soldOut = false) {
  // Sold out: open the Robux page without a method, so it starts on one that is available.
  const query = amount ? (soldOut ? `?amount=${amount}` : `?method=${METHOD}&amount=${amount}`) : "";
  return `${localeHref(locale, "/robux")}${query}`;
}

/** Input width that hugs the number: digits are 1ch (tabular), separators about 0.35ch. */
function amountWidth(text: string) {
  const digits = Math.max(2, text.replace(/\D/g, "").length);
  const separators = text.length - text.replace(/\D/g, "").length;
  return `calc(${digits}ch + ${separators * 0.35}ch + 0.25rem)`;
}

/**
 * Home Robux section, two columns:
 * - left: heading, "how it works" as a plain numbered list, the limits and a text link to /robux;
 * - right: the calculator as a receipt — big amount, a tick-mark ruler slider (same tick motif as
 *   the hero dial), amount chips, a perforated tear line, then the total and the buy button.
 */
export function RobuxSection() {
  const { locale, dict } = useI18n();
  const t = dict.robuxTeaser;
  const amountId = useId();
  const hintId = useId();
  // The amount can be typed freely; the ruler and the chips set it to a preset.
  const { robuxRates: rates, soldOut, robuxStock, storeOpen, stats } = useStoreSettings();
  const outOfStock = isRobuxOutOfStock(robuxStock);
  /** Largest order right now: the daily limit or what is left in stock. */
  const maxAmount = getRobuxOrderMax(METHOD, robuxStock);
  /** Ruler stops: the presets that fit, then everything left in stock. */
  const stops = presets.filter((preset) => preset <= maxAmount);
  if (stops.at(-1) !== maxAmount) stops.push(maxAmount);
  const [amount, setAmount] = useState<number | null>(Math.min(presets[DEFAULT_INDEX], maxAmount));
  const methodSoldOut = outOfStock || soldOut.robuxMethods.includes(METHOD);

  const valid = amount !== null && amount >= robuxConfig.minAmount && amount <= maxAmount;
  const amountValue = amount ?? 0;
  const price = valid ? calculateRobuxPrice(METHOD, amountValue, rates) : null;
  const { rate } = getRobuxTier(METHOD, amountValue, rates);
  /** Ruler position: the largest stop not above the typed amount. */
  const index = Math.max(
    0,
    stops.findLastIndex((preset) => preset <= amountValue),
  );
  const fill = stops.length > 1 ? (index / (stops.length - 1)) * 100 : 100;

  const setFromInput = (raw: string) => {
    const digits = raw.replace(/\D/g, "").replace(/^0+/, "").slice(0, 6);
    setAmount(digits ? Number(digits) : null);
  };

  return (
    <section id="robux" aria-labelledby="robux-title" className="relative py-16 lg:py-24">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-16">
        {/* Left: words */}
        <div className="flex flex-col">
          <SectionHeading
            id="robux-title"
            eyebrow={t.eyebrow}
            title={
              <>
                {t.titleStart} <span className="text-highlight">{t.titleHighlight}</span>
              </>
            }
            description={t.description}
          />

          <Reveal delay={0.05} className="mt-10">
            <h3 className="text-sm font-semibold text-ink-900">{t.howTitle}</h3>
            <ol className="mt-3 border-b border-brand-100">
              {t.steps.map((step, stepIndex) => (
                <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-x-2 border-t border-brand-100 py-4">
                  <span className="pt-0.5 text-sm font-semibold text-brand-500 tabular-nums">
                    {String(stepIndex + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <span className="block font-semibold text-ink-900">{step.title}</span>
                    <span className="mt-0.5 block text-sm text-pretty text-ink-500">{step.description}</span>
                  </span>
                </li>
              ))}
            </ol>
            {LIMITS ? (
              <p className="mt-4 text-sm text-ink-500">
                {interpolate(t.notes.limit, {
                  daily: formatNumber(LIMITS.daily, locale),
                  monthly: formatNumber(LIMITS.monthly, locale),
                })}
              </p>
            ) : null}
          </Reveal>

          <Reveal delay={0.1} className="mt-8 lg:mt-auto lg:pt-8">
            <p className="text-sm text-ink-500">{t.cta.title}</p>
            <Link
              href={robuxPageHref(locale)}
              className="group mt-1 inline-flex min-h-11 items-center gap-2 font-semibold text-ink-900"
            >
              <span className="bg-linear-to-r from-brand-400 to-brand-400 bg-size-[0%_2px] bg-bottom-left bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover:bg-size-[100%_2px]">
                {t.cta.button}
              </span>
              <ArrowRight
                className="size-4 text-brand-500 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </Reveal>
        </div>

        {/* Right: the receipt */}
        <Reveal
          delay={0.1}
          className="relative self-start overflow-hidden rounded-[2rem] bg-white shadow-[0_40px_80px_-40px_rgb(118_29_63/0.35)] ring-1 ring-brand-100"
        >
          <div className="p-6 sm:p-9">
            <StoreClosedNotice className="mb-6" />

            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <label htmlFor={amountId} className="text-sm font-medium text-ink-500">
                {t.youGet}
              </label>
              {/* Live numbers: Robux in stock (admin) and delivered Send Username orders (real count). */}
              {robuxStock !== null || stats.sendUsernameCompleted !== null ? (
                <p className="flex flex-wrap items-center gap-x-3 text-xs text-ink-500">
                  {robuxStock !== null ? (
                    <span>{interpolate(dict.robux.stock, { amount: formatNumber(robuxStock, locale) })}</span>
                  ) : null}
                  {stats.sendUsernameCompleted !== null ? (
                    <span className="inline-flex items-center gap-1">
                      <BadgeCheck className="size-3.5 text-brand-500" aria-hidden="true" />
                      {interpolate(dict.robux.successCount, {
                        count: formatNumber(stats.sendUsernameCompleted, locale),
                      })}
                    </span>
                  ) : null}
                </p>
              ) : null}
            </div>

            <div className="mt-3 flex min-w-0 items-end gap-3 sm:gap-4">
              <RobuxIcon className="mb-2 size-10 shrink-0 self-center sm:size-12" aria-hidden="true" />
              {/* Typeable amount: a dashed underline says "you can edit this"; solid on focus. */}
              <input
                id={amountId}
                inputMode="numeric"
                autoComplete="off"
                value={amount === null ? "" : formatNumber(amount, locale)}
                onChange={(event) => setFromInput(event.target.value)}
                placeholder={formatNumber(robuxConfig.minAmount, locale)}
                aria-invalid={!valid}
                aria-describedby={hintId}
                // Grows with the number (1ch = one digit; the "." is narrower) + a little room.
                style={{ width: amountWidth(amount === null ? "" : formatNumber(amount, locale)) }}
                className={cn(
                  "min-w-0 border-b-2 border-dashed bg-transparent pb-1 text-[clamp(2.75rem,14vw,4.5rem)] leading-none font-bold tracking-[-0.04em] text-ink-900 tabular-nums transition-colors outline-none placeholder:text-ink-300 focus:border-solid",
                  valid
                    ? "border-brand-200 hover:border-brand-400 focus:border-brand-500"
                    : "border-blush-400 focus:border-blush-500",
                )}
              />
              <span className="shrink-0 pb-3 text-lg font-medium text-ink-500">Robux</span>
            </div>
            <p id={hintId} className={cn("mt-3 text-xs", valid ? "text-ink-500" : "font-medium text-blush-700")}>
              {interpolate(dict.robux.amountHint, {
                min: formatNumber(robuxConfig.minAmount, locale),
                max: formatNumber(maxAmount, locale),
              })}
            </p>

            {/* Ruler: one tick per stop (filled up to the pick); the real control is the range input on top. */}
            <div className="relative mt-8 h-10">
              <div aria-hidden="true" className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
                {stops.map((stop, stopIndex) => (
                  <span
                    key={stop}
                    className={cn(
                      "w-0.5 rounded-full transition-colors duration-200",
                      stopIndex % 2 === 0 ? "h-6" : "h-3.5",
                      stopIndex <= index ? "bg-brand-500" : "bg-ink-900/15 dark:bg-white/20",
                    )}
                  />
                ))}
              </div>
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-3 h-0.5 -translate-y-1/2 rounded-full bg-brand-500 transition-[width] duration-200"
                style={{ width: `calc((100% - 1.5rem) * ${fill / 100})` }}
              />
              <input
                type="range"
                min={0}
                max={stops.length - 1}
                step={1}
                value={index}
                onChange={(event) => setAmount(stops[Number(event.target.value)])}
                aria-label={t.sliderLabel}
                aria-valuetext={`${formatNumber(stops[index], locale)} Robux`}
                className="relative h-10 w-full cursor-pointer appearance-none bg-transparent focus-visible:outline-none [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-coal dark:[&::-moz-range-thumb]:bg-brand-400 [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-coal dark:[&::-webkit-slider-thumb]:bg-brand-400 [&::-webkit-slider-thumb]:shadow-[0_4px_12px_rgb(34_22_28/0.35)] [&::-webkit-slider-thumb]:transition-transform focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-brand-300 active:[&::-webkit-slider-thumb]:scale-110"
              />
            </div>

            <div role="group" aria-label={t.amountsLabel} className="mt-5 flex flex-wrap gap-1.5">
              {presets.map((preset) => {
                const active = preset === amount;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    disabled={outOfStock || preset > maxAmount}
                    onClick={() => setAmount(preset)}
                    className={cn(
                      "min-h-9 rounded-full px-3.5 text-sm font-medium tabular-nums transition-[background-color,color,transform] duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100",
                      active
                        ? "bg-coal text-snow dark:bg-brand-400 dark:text-coal"
                        : "bg-brand-50 text-ink-700 enabled:hover:bg-brand-100",
                    )}
                  >
                    {formatNumber(preset, locale)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tear line with two notches, like a receipt. */}
          <div aria-hidden="true" className="relative h-0">
            <span className="absolute inset-x-8 top-0 border-t-2 border-dashed border-brand-100" />
            <span className="absolute top-0 -left-4 size-8 -translate-y-1/2 rounded-full bg-(--page-bg,var(--color-white)) ring-1 ring-brand-100" />
            <span className="absolute top-0 -right-4 size-8 -translate-y-1/2 rounded-full bg-(--page-bg,var(--color-white)) ring-1 ring-brand-100" />
          </div>

          <div className="grid gap-5 p-6 sm:grid-cols-[1fr_auto] sm:items-end sm:p-9">
            <div>
              <p className="text-sm text-ink-500">{t.total}</p>
              <m.p
                key={price ?? "none"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                aria-live="polite"
                className="mt-1 text-4xl font-bold tracking-tight text-ink-900 tabular-nums"
              >
                {price === null ? "—" : formatIDR(price)}
              </m.p>
              <p className="mt-1.5 text-xs text-ink-500">
                {formatIDR(rate)} {dict.common.perRobux} · {t.method}
                {methodSoldOut ? (
                  <span className="ml-2 inline-block rounded-full bg-coal px-2 py-0.5 text-[11px] font-semibold text-snow">
                    {dict.common.soldOut}
                  </span>
                ) : null}
              </p>
            </div>
            {valid ? (
              <Link
                href={robuxPageHref(locale, amountValue, methodSoldOut)}
                className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}
              >
                <Zap className="size-4" aria-hidden="true" />
                {interpolate(storeOpen ? t.buy : dict.preorder.buyRobux, {
                  amount: formatNumber(amountValue, locale),
                })}
              </Link>
            ) : (
              // Not a link while the amount is out of range (said above).
              <span
                aria-disabled="true"
                className={buttonVariants({
                  size: "lg",
                  className: "pointer-events-none w-full opacity-50 sm:w-auto",
                })}
              >
                <Zap className="size-4" aria-hidden="true" />
                {dict.checkout.buyNow}
              </span>
            )}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
