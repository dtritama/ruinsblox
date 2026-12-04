"use client";

import { animate, m, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowRight, BadgeCheck, CheckCircle2, ShieldCheck, UserRound } from "lucide-react";
import { useEffect, type CSSProperties, type ReactNode } from "react";

import { useStoreSettings } from "@/components/providers/settings-provider";
import { LogoMark } from "@/components/ui/logo";
import { ProductArt } from "@/components/ui/product-art";
import { RobuxIcon } from "@/components/ui/robux-icon";
import { formatNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";
import { SAMPLE_DELIVERIES, type RecentDeliveries, type RecentDelivery } from "@/lib/recent-deliveries";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring", stiffness: 140, damping: 16 } as const;
const ROBUX_ACCENT = ["#ffa3c1", "#cf2f69"] as const;

/**
 * Home hero: a very large three-line headline with objects placed around the words — a pink
 * toggle switching on, a pocket with real "order completed" cards fanned out of it, a cursor that
 * clicks, the Roblox logo and the Robux symbol as glossy tiles — then one line of text and one
 * big "Start exploring" button. Every object is decoration (hidden from screen readers) and sized
 * in `em`, so it scales with the headline.
 */
export function Hero({ deliveries }: { deliveries: RecentDeliveries }) {
  const { dict } = useI18n();
  const { storeOpen } = useStoreSettings();
  const hero = dict.hero;
  const reduce = useReducedMotion();
  // Latest real completed orders (both methods); samples while there are none yet.
  const real = [...deliveries["send-username"], ...deliveries.gamepass];
  const pool = real.length > 0 ? real : [...SAMPLE_DELIVERIES["send-username"], ...SAMPLE_DELIVERIES.gamepass];
  const cards = Array.from({ length: 4 }, (_, index) => pool[index % pool.length]!);

  const enter = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: EASE },
        };

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-svh flex-col justify-center overflow-hidden pt-28 pb-16 lg:pt-32"
    >
      <HeroBackdrop />

      <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <m.p
          {...enter(0)}
          className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 py-1.5 pr-4 pl-2 text-sm font-medium text-ink-700 backdrop-blur"
        >
          <span className="relative flex size-2.5 items-center justify-center">
            <span
              className={cn(
                "absolute inset-0 rounded-full motion-safe:animate-ping",
                storeOpen ? "bg-brand-400/70" : "bg-blush-400/70",
              )}
            />
            <span className={cn("relative size-2 rounded-full", storeOpen ? "bg-brand-500" : "bg-blush-500")} />
          </span>
          {storeOpen ? hero.statusOpen : hero.statusClosed}
        </m.p>

        {/* Below 1280px the card fan sits above the headline (no room beside the words). */}
        <div aria-hidden="true" className="mt-8 text-[3.4rem] md:text-[4.6rem] xl:hidden">
          <CardPocket cards={cards} reduce={reduce} />
        </div>

        <h1
          id="hero-title"
          className="mt-6 text-[2.9rem] leading-[0.92] font-extrabold tracking-[-0.055em] text-ink-900 sm:text-7xl lg:text-[6.6rem] xl:mt-10 xl:text-[7.6rem]"
        >
          {/* Line 1: words + toggle (+ the Roblox tile on wide screens) */}
          <span className="flex items-center justify-center gap-[0.18em]">
            <Deco className="hidden xl:inline-flex">
              <Float delay={0.2} reduce={reduce} from={{ x: -60, rotate: -40 }} rotate={-14}>
                <RobloxTile />
              </Float>
            </Deco>
            <Line delay={0.1} reduce={reduce}>
              {hero.lines[0]}
            </Line>
            <Deco>
              <Float delay={0.45} reduce={reduce} from={{ x: 40, rotate: 30 }} rotate={14}>
                <Toggle reduce={reduce} />
              </Float>
            </Deco>
          </span>

          {/* Line 2: pocket with order cards + words */}
          <span className="flex items-center justify-center gap-[0.22em]">
            <Deco className="hidden xl:inline-flex">
              <CardPocket cards={cards} reduce={reduce} />
            </Deco>
            <Line delay={0.2} reduce={reduce}>
              {hero.lines[1]}
            </Line>
          </span>

          {/* Line 3: pink words + glossy tiles */}
          <span className="flex items-center justify-center gap-[0.2em]">
            <Line delay={0.3} reduce={reduce} className="text-brand-500">
              {hero.highlight}
            </Line>
            <Deco>
              <TileStack reduce={reduce} />
            </Deco>
          </span>
        </h1>

        <m.p {...enter(0.55)} className="mt-8 max-w-xl text-base text-pretty text-ink-500 sm:text-lg">
          {hero.description}
        </m.p>

        <m.div {...enter(0.7)} className="mt-9 w-full max-w-md">
          <StartButton href="#robux">{hero.cta}</StartButton>
        </m.div>
      </div>
    </section>
  );
}

function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-linear-to-b from-brand-50/80 via-white to-white dark:from-brand-50 dark:via-(--page-bg) dark:to-(--page-bg)" />
      <div className="absolute inset-0 bg-grid mask-[radial-gradient(ellipse_at_50%_45%,black_15%,transparent_65%)]" />
      <div className="absolute top-[18%] left-1/2 size-[46rem] -translate-x-1/2 rounded-full bg-brand-100/70 blur-3xl dark:opacity-50" />
    </div>
  );
}

/** One headline line: rises out of a mask on load. */
function Line({
  children,
  delay,
  reduce,
  className,
}: {
  children: ReactNode;
  delay: number;
  reduce: boolean | null;
  className?: string;
}) {
  return (
    <span className="inline-block overflow-hidden pt-[0.04em] pb-[0.1em]">
      <m.span
        initial={reduce ? false : { y: "110%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.95, delay, ease: EASE }}
        className={cn("inline-block whitespace-nowrap", className)}
      >
        {children}
      </m.span>
    </span>
  );
}

/** Decoration inside the heading: hidden from screen readers, normal text styles reset. */
function Deco({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center leading-normal font-normal tracking-normal select-none",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Flies in from `from`, settles at `rotate`, then bobs gently. */
function Float({
  children,
  delay,
  reduce,
  from,
  rotate,
  bob = 0.06,
  duration = 5,
}: {
  children: ReactNode;
  delay: number;
  reduce: boolean | null;
  from: { x?: number; y?: number; rotate?: number };
  rotate: number;
  bob?: number;
  duration?: number;
}) {
  return (
    <m.span
      className="inline-flex"
      initial={reduce ? false : { opacity: 0, scale: 0.6, ...from }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate }}
      transition={{ ...SPRING, delay }}
    >
      <m.span
        className="inline-flex"
        animate={reduce ? undefined : { y: [`0em`, `-${bob}em`, `0em`] }}
        transition={{ duration, repeat: Infinity, ease: "easeInOut", delay: delay + 1 }}
      >
        {children}
      </m.span>
    </m.span>
  );
}

/** Pink switch that flips on shortly after the page loads. */
function Toggle({ reduce }: { reduce: boolean | null }) {
  return (
    <m.span
      className="relative inline-flex h-[0.62em] w-[1.25em] items-center rounded-full p-[0.07em] shadow-[0_0.12em_0.3em_-0.08em_rgb(207_47_105/0.6),inset_0_-0.04em_0.06em_rgb(0_0_0/0.15)] ring-[0.05em] ring-white"
      initial={reduce ? false : { backgroundColor: "#d9cdd3" }}
      animate={{ backgroundColor: "#f774a0" }}
      transition={{ delay: 1.1, duration: 0.4 }}
    >
      <span className="pointer-events-none absolute inset-x-[0.12em] top-[0.06em] h-[0.18em] rounded-full bg-white/40" />
      <m.span
        className="relative size-[0.48em] rounded-full bg-snow shadow-[0_0.04em_0.1em_rgb(0_0_0/0.25)]"
        initial={reduce ? false : { x: "0em" }}
        animate={{ x: "0.63em" }}
        transition={{ delay: 1.1, ...SPRING }}
      />
    </m.span>
  );
}

const fan = [
  { rotate: -34, x: -0.95, y: -0.1 },
  { rotate: -18, x: -0.4, y: -0.32 },
  { rotate: -4, x: 0.18, y: -0.42 },
  { rotate: 12, x: 0.78, y: -0.3 },
] as const;

const tones = [
  "bg-white text-ink-900 ring-ink-900/10 dark:bg-[#2a1d23] dark:ring-white/10",
  "bg-blush-200 text-coal ring-black/5 dark:bg-blush-300",
  "bg-coal text-snow ring-white/10",
  "bg-brand-300 text-coal ring-black/5",
] as const;

/**
 * A dark-rimmed pocket with four small "order completed" cards fanned out of it, and a cursor
 * that clicks on it. Hover spreads the fan a little more.
 */
function CardPocket({ cards, reduce }: { cards: RecentDelivery[]; reduce: boolean | null }) {
  return (
    <m.span
      className="group/pocket relative inline-block h-[1.35em] w-[2.9em]"
      initial={reduce ? false : { opacity: 0, y: "0.3em" }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
    >
      {cards.map((card, index) => {
        const spot = fan[index]!;
        return (
          <m.span
            key={index}
            className="absolute bottom-[0.18em] left-[0.75em] origin-bottom"
            style={{ zIndex: index + 1 }}
            initial={reduce ? false : { rotate: 0, x: "0em", y: "0.5em", opacity: 0 }}
            animate={{ rotate: spot.rotate, x: `${spot.x}em`, y: `${spot.y}em`, opacity: 1 }}
            transition={{ ...SPRING, delay: 0.55 + index * 0.12 }}
          >
            <span className="block transition-transform duration-500 ease-out group-hover/pocket:-translate-y-[0.08em]">
              <MiniOrderCard card={card} tone={tones[index]!} />
            </span>
          </m.span>
        );
      })}

      {/* Front of the pocket: frosted glass with a dark rim, covering the cards' lower half. */}
      <span className="absolute inset-x-0 bottom-0 z-10 h-[0.62em] rounded-[0.2em] border-[0.055em] border-coal bg-white/55 shadow-[0_0.18em_0.35em_-0.15em_rgb(34_22_28/0.45)] backdrop-blur-md dark:bg-white/10" />

      {/* Cursor clicking on the pocket. */}
      <m.span
        className="absolute right-[0.32em] -bottom-[0.38em] z-20"
        initial={reduce ? false : { opacity: 0, x: "0.4em", y: "0.4em" }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ ...SPRING, delay: 1.2 }}
      >
        <m.span
          className="block"
          animate={reduce ? undefined : { scale: [1, 1, 0.82, 1, 1] }}
          transition={{ duration: 3, repeat: Infinity, times: [0, 0.7, 0.78, 0.86, 1], delay: 2 }}
        >
          <Cursor />
        </m.span>
      </m.span>
    </m.span>
  );
}

/** Small "order completed" card (decoration): avatar, masked name, badge, Robux received. */
function MiniOrderCard({ card, tone }: { card: RecentDelivery; tone: string }) {
  const { locale, dict } = useI18n();
  const copy = dict.hero.card;
  return (
    <span
      className={cn(
        "flex h-[1em] w-[1.45em] flex-col justify-between rounded-[0.1em] p-[0.09em] text-left shadow-[0_0.1em_0.25em_-0.08em_rgb(34_22_28/0.35)] ring-1",
        tone,
      )}
    >
      <span className="flex items-center justify-between gap-[0.05em]" style={{ fontSize: "0.09em" }}>
        <span className="flex min-w-0 items-center gap-[0.4em]">
          {card.avatarUrl ? (
            // Roblox CDN headshot (allowed in the CSP).
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.avatarUrl} alt="" className="size-[2.2em] shrink-0 rounded-full bg-white/60" />
          ) : (
            <LogoMark size={22} className="size-[2.2em]" />
          )}
          <span className="truncate text-[1em] font-semibold opacity-80">{card.name}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-[0.25em] rounded-full bg-black/8 px-[0.6em] py-[0.25em] text-[0.85em] font-semibold dark:bg-white/10">
          <BadgeCheck className="size-[1.1em]" />
          {copy.success}
        </span>
      </span>
      <span style={{ fontSize: "0.09em" }}>
        <span className="block text-[0.8em] font-semibold tracking-[0.12em] uppercase opacity-60">
          {copy.youReceived}
        </span>
        <span className="mt-[0.2em] flex items-center gap-[0.35em] text-[2.7em] leading-none font-extrabold tracking-tight">
          <RobuxIcon className="size-[0.85em]" />
          {formatNumber(card.robux, locale)}
        </span>
      </span>
    </span>
  );
}

/** Arrow cursor with a white edge. */
function Cursor() {
  return (
    <svg viewBox="0 0 24 24" className="size-[0.55em] drop-shadow-[0_0.06em_0.08em_rgb(34_22_28/0.35)]">
      <path
        d="M4 2.5 20 11l-7.1 1.9L9.3 20 4 2.5Z"
        fill="#22161c"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Glossy rounded tile (shared look for the Roblox, Robux and shield tiles). */
function Tile({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <span
      style={style}
      className={cn(
        "relative grid size-[0.95em] place-items-center overflow-hidden rounded-[0.24em] shadow-[0_0.14em_0.3em_-0.1em_rgb(34_22_28/0.45)] ring-[0.03em]",
        className,
      )}
    >
      {/* Top shine */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/35 to-transparent" />
      {children}
    </span>
  );
}

/** The Roblox logo shape (tilted square with a square hole) on a silver tile. */
function RobloxTile() {
  return (
    <Tile className="bg-linear-to-br from-white to-[#e7dde2] ring-white dark:from-[#3a2b32] dark:to-[#22161c] dark:ring-white/10">
      <svg viewBox="0 0 100 100" className="size-[0.58em] rotate-[14deg]">
        <path
          fill="currentColor"
          className="text-coal dark:text-snow"
          fillRule="evenodd"
          d="M4 0h92a4 4 0 0 1 4 4v92a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Zm33 37v26h26V37H37Z"
        />
      </svg>
    </Tile>
  );
}

/** Robux symbol tile, Roblox logo tile and a pink "safe" tile, overlapping. */
function TileStack({ reduce }: { reduce: boolean | null }) {
  return (
    <span className="relative inline-flex h-[1.2em] w-[2.2em] items-center">
      <span className="absolute top-[0.02em] left-0" style={{ zIndex: 1 }}>
        <Float delay={0.6} reduce={reduce} from={{ y: 40, rotate: -30 }} rotate={-10} duration={4.6}>
          <Tile className="bg-linear-to-br from-[#3a2b32] to-coal ring-white/10">
            <RobuxIcon className="size-[0.55em]" />
          </Tile>
        </Float>
      </span>
      <span className="absolute top-[0.18em] left-[0.58em]" style={{ zIndex: 2 }}>
        <Float delay={0.72} reduce={reduce} from={{ y: 50, rotate: 30 }} rotate={6} duration={5.4}>
          <Tile className="bg-white/60 ring-white backdrop-blur-md dark:bg-white/10 dark:ring-white/15">
            <ShieldCheck className="size-[0.5em] text-brand-500" strokeWidth={2.2} />
          </Tile>
        </Float>
      </span>
      <span className="absolute top-[0.3em] left-[1.18em]" style={{ zIndex: 3 }}>
        <Float delay={0.84} reduce={reduce} from={{ y: 60, rotate: -20 }} rotate={-8} duration={5}>
          <Tile className="bg-linear-to-br from-brand-300 to-brand-500 ring-white/70 dark:ring-white/20">
            <RobloxMarkWhite />
          </Tile>
        </Float>
      </span>
    </span>
  );
}

function RobloxMarkWhite() {
  return (
    <svg viewBox="0 0 100 100" className="size-[0.52em] rotate-[14deg]">
      <path
        fill="#ffffff"
        fillRule="evenodd"
        d="M4 0h92a4 4 0 0 1 4 4v92a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Zm33 37v26h26V37H37Z"
      />
    </svg>
  );
}

/** Big dark button with a pink corner that grows on hover. */
function StartButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <span className="block rounded-[1.4rem] bg-ink-900/5 p-1.5 ring-1 ring-ink-900/5 dark:bg-white/5 dark:ring-white/10">
      <a
        href={href}
        className="group relative flex h-16 w-full items-center justify-center overflow-hidden rounded-2xl bg-coal text-lg font-semibold text-snow shadow-[0_18px_40px_-18px_rgb(34_22_28/0.8),inset_0_1px_0_rgb(255_255_255/0.12)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
      >
        {/* Fine grain on the dark surface. */}
        <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] bg-size-[6px_6px]" />
        <span className="relative">{children}</span>
        <ArrowRight
          aria-hidden="true"
          className="relative ml-2 size-5 transition-transform duration-300 group-hover:translate-x-1"
        />
        <span
          aria-hidden="true"
          className="absolute top-2 right-2 size-12 origin-top-right rounded-tr-xl bg-linear-to-bl from-brand-300 to-brand-500 transition-transform duration-300 [clip-path:polygon(0_0,100%_0,100%_100%)] group-hover:scale-125"
        />
      </a>
    </span>
  );
}

/** "26 Nov 2026", in Jakarta time (same on server and browser). */
function formatFinished(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

/**
 * One "order completed" card. `active` = top of its deck: the Robux count runs up and the steps
 * tick in each time it gets there; cards behind it are plain shells. Hidden from screen readers.
 */
export function OrderCard({ card, active = true }: { card: RecentDelivery; active?: boolean }) {
  const { locale, dict } = useI18n();
  const { card: copy } = dict.hero;
  const { product, progress } = dict.hero.cards[card.method];
  const count = useMotionValue(active ? 0 : card.robux);
  const rounded = useTransform(count, (value) => formatNumber(Math.round(value), locale));

  useEffect(() => {
    if (!active) return;
    count.set(0);
    const controls = animate(count, card.robux, { duration: 1.6, delay: 0.25, ease: EASE });
    return () => controls.stop();
  }, [active, count, card.robux]);

  return (
    <div className="relative rounded-[1.75rem] border border-white bg-white/95 p-5 shadow-[0_30px_70px_-24px_rgb(207_47_105/0.45)] backdrop-blur-xl dark:border-brand-200">
      <m.div initial={false} animate={{ opacity: active ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-3">
          {card.avatarUrl ? (
            // Roblox CDN headshot (allowed in the CSP).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={card.avatarUrl}
              alt=""
              width={44}
              height={44}
              draggable={false}
              className="size-11 shrink-0 rounded-full bg-brand-50"
            />
          ) : (
            <ProductArt
              icon="coins"
              accent={ROBUX_ACCENT}
              className="grid size-11 shrink-0 place-items-center rounded-full"
              iconClassName="relative size-5 text-snow"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink-900">{product}</p>
            <p className="flex items-center gap-1 truncate text-xs text-ink-500">
              <UserRound className="size-3 shrink-0" aria-hidden="true" /> {card.name}
              {card.finishedAt ? <span className="truncate"> · {formatFinished(card.finishedAt, locale)}</span> : null}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-800">
            <BadgeCheck className="size-3.5" aria-hidden="true" /> {copy.success}
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-brand-50 px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-brand-700 uppercase">{copy.youReceived}</p>
            <p className="mt-1 flex items-center gap-2 text-3xl font-extrabold text-ink-900 tabular-nums">
              <RobuxIcon className="size-6" aria-hidden="true" />
              <m.span>{rounded}</m.span>
            </p>
          </div>
          <span className="pb-1 text-xs text-ink-500">Robux</span>
        </div>

        <ol className="mt-4 grid gap-1.5">
          {progress.map((label, index) => (
            <m.li
              key={label}
              initial={active ? { opacity: 0, x: -8 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + index * 0.3 }}
              className="flex items-center gap-2 text-sm text-ink-700"
            >
              <CheckCircle2 className="size-4 text-brand-500" aria-hidden="true" />
              {label}
            </m.li>
          ))}
        </ol>
      </m.div>
    </div>
  );
}
