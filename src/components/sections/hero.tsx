"use client";

import { animate, m, useMotionValue, useTransform } from "motion/react";
import { BadgeCheck, CheckCircle2, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { useStoreSettings } from "@/components/providers/settings-provider";
import { buttonVariants } from "@/components/ui/button";
import { CloudBank } from "@/components/ui/cloud-bank";
import { ProductArt } from "@/components/ui/product-art";
import { RobuxIcon } from "@/components/ui/robux-icon";
import { robuxConfig } from "@/data/robux";
import { localeHref } from "@/i18n/config";
import { formatNumber, interpolate } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";
import { SAMPLE_DELIVERIES, type RecentDeliveries, type RecentDelivery } from "@/lib/recent-deliveries";
import { cn } from "@/lib/utils";

import logo from "@/components/ui/logo-assets/ruinsblox.png";

import "./hero.css";

const EASE = [0.22, 1, 0.36, 1] as const;
const ROBUX_ACCENT = ["#ffa3c1", "#cf2f69"] as const;
/** Latest completed orders shown in the fan (phones show 3, see hero.css). */
const FAN_CARDS = 5;
/** How crooked each card lies in the stack before it fans out. */
const MESSY = [-8, 6, -4, 9, -6];

/**
 * Home hero: a stack of "order completed" cards (the last real orders) rises
 * from the bottom and fans out into an arc, while the two-line headline, two speech
 * bubbles, one line of text and the buy button come in (hero.css). Plays once per visit. The cards
 * are decoration (hidden from screen readers).
 */
export function Hero({ deliveries }: { deliveries: RecentDeliveries }) {
  const { locale, dict } = useI18n();
  const hero = dict.hero;
  const completed = useStoreSettings().stats.sendUsernameCompleted;
  // The page stays mounted (hidden) while browsing: without this the entrance would replay.
  const [played, setPlayed] = useState(false);

  // Latest real completed orders (both methods), newest first; samples while there are none yet.
  const real = [...deliveries["send-username"], ...deliveries.gamepass].sort((a, b) =>
    (b.finishedAt ?? "").localeCompare(a.finishedAt ?? ""),
  );
  const orders = (
    real.length > 0 ? real : [...SAMPLE_DELIVERIES["send-username"], ...SAMPLE_DELIVERIES.gamepass]
  ).slice(0, FAN_CARDS);

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className={cn(
        "relative isolate flex min-h-svh flex-col justify-center overflow-hidden pt-28 pb-12 sm:pt-32",
        !played && "hero-playing",
      )}
    >
      <Sky />

      <div className="relative mx-auto w-full max-w-6xl">
        <FloatingTiles className="hidden lg:block" left="top-[12%] left-[6%]" right="top-[12%] right-[6%]" />

        <h1 id="hero-title" className="px-4 text-center text-ink-900">
          <Line
            delay={1.05}
            className="text-[1.6rem] leading-tight font-normal tracking-[-0.03em] sm:text-4xl lg:text-5xl"
          >
            {hero.lines[0]}
          </Line>{" "}
          <Line
            delay={1.17}
            className="text-[2.4rem] leading-[1.05] font-bold tracking-[-0.04em] text-balance uppercase sm:text-6xl lg:text-[5.25rem]"
          >
            {hero.lines[1]} <span className="text-brand-500 dark:text-brand-400">{hero.highlight}</span>
          </Line>
        </h1>
      </div>

      <div className="relative mx-auto mt-5 w-full max-w-[76rem] sm:mt-6">
        <div className="flex items-end justify-between gap-3 px-4 pb-4 sm:px-10 lg:absolute lg:inset-x-0 lg:bottom-full lg:-mb-8 lg:pb-0">
          <Bubble delay={1.35} rotate={-7} className="bg-brand-600 text-snow dark:bg-brand-400 dark:text-coal">
            {completed
              ? interpolate(hero.bubbles.completed, { count: formatNumber(completed, locale) })
              : hero.bubbles.username}
          </Bubble>
          <Bubble delay={1.45} rotate={7} className="bg-[#fbc196] text-coal">
            {interpolate(hero.bubbles.minimum, { amount: formatNumber(robuxConfig.minAmount, locale) })}
          </Bubble>
        </div>

        <ul
          aria-hidden="true"
          className="hero-fan"
          style={{ "--count": orders.length } as CSSProperties}
          // The cards finish last: from here on nothing replays.
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget.firstElementChild) setPlayed(true);
          }}
        >
          {orders.map((order, index) => (
            <li
              key={index}
              className="hero-card"
              style={{ "--i": index, "--m": `${MESSY[index % MESSY.length]}deg` } as CSSProperties}
            >
              <FanOrderCard card={order} />
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-6 flex flex-col items-center gap-5 px-4 text-center sm:mt-8">
        {/* Small screens have no room beside the headline: the tiles float beside the button. */}
        <FloatingTiles
          className="lg:hidden"
          left="bottom-1 left-[9%] sm:left-[20%]"
          right="right-[9%] bottom-1 sm:right-[20%]"
        />
        <p
          className={cn("hero-rise", "max-w-md text-base text-pretty text-ink-700 sm:text-lg")}
          style={{ animationDelay: "1.2s" }}
        >
          {hero.description}
        </p>
        <div className="hero-rise" style={{ animationDelay: "1.3s" }}>
          <Link
            href={localeHref(locale, "/robux")}
            className={buttonVariants({
              size: "lg",
              className:
                "bg-coal text-snow shadow-none hover:bg-coal/85 dark:bg-brand-400 dark:text-coal dark:hover:bg-brand-300",
            })}
          >
            {hero.buyRobux}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Sky behind the hero: pink at the top melting into white, with big white cloud banks on both sides. */
function Sky() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-b from-[#f7b3cb] via-[#fbd5e3] via-45% to-white to-85% dark:from-[#3a1626] dark:via-[#1d0f16] dark:to-(--page-bg)" />
      <CloudBank className="top-[6%] -left-[11rem] w-[22rem] sm:-left-[9rem] sm:w-[28rem] lg:-left-[5rem] lg:w-[30rem]" />
      <CloudBank
        flip
        className="top-[12%] -right-[11rem] w-[22rem] [animation-delay:-9s] sm:-right-[9rem] sm:w-[28rem] lg:-right-[5rem] lg:w-[30rem]"
      />
      {/* Low clouds rising behind the cards. */}
      <CloudBank low className="bottom-[2%] -left-[10rem] w-[38rem] [animation-delay:-4s] lg:w-[52rem]" />
      <CloudBank low flip className="-right-[10rem] bottom-[6%] w-[38rem] [animation-delay:-13s] lg:w-[52rem]" />
    </div>
  );
}

/** One headline line: rises out of a mask. */
function Line({ children, delay, className }: { children: ReactNode; delay: number; className: string }) {
  return (
    <span className={cn("block overflow-hidden pb-[0.08em]", className)}>
      <span className={cn("hero-line", "inline-block")} style={{ animationDelay: `${delay}s` }}>
        {children}
      </span>
    </span>
  );
}

/** The gold Robux tile on the left and the pink Roblox tile on the right. */
function FloatingTiles({ className, left, right }: { className: string; left: string; right: string }) {
  const size = "text-[2.75rem] sm:text-[3.75rem] lg:text-[4.75rem]";
  return (
    <div aria-hidden="true" className={className}>
      <FloatingTile
        delay={1.5}
        rotate={-12}
        className={cn(size, left)}
        tileClassName="bg-linear-to-br from-[#3a2b32] to-coal ring-white/10 dark:from-[#7d5566] dark:to-[#46303a] dark:ring-white/25"
      >
        <RobuxIcon className="size-[0.55em]" />
      </FloatingTile>
      <FloatingTile
        delay={1.6}
        rotate={12}
        className={cn(size, right)}
        tileClassName="bg-linear-to-br from-brand-300 to-brand-500 ring-white/70 dark:ring-white/20"
      >
        <RobloxMark className="size-[0.52em] rotate-[14deg] text-snow" />
      </FloatingTile>
    </div>
  );
}

/** Glossy tile that pops in, then floats up and down (hero.css). */
function FloatingTile({
  children,
  delay,
  rotate,
  className,
  tileClassName,
}: {
  children: ReactNode;
  delay: number;
  rotate: number;
  className: string;
  tileClassName: string;
}) {
  return (
    <span
      className={cn("hero-bubble", "pointer-events-none absolute", className)}
      style={{ transform: `rotate(${rotate}deg)`, animationDelay: `${delay}s` }}
    >
      <span className="hero-float block">
        <Tile className={tileClassName}>{children}</Tile>
      </span>
    </span>
  );
}

/** Glossy rounded tile (Robux / Roblox tiles). */
function Tile({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <span
      style={style}
      className={cn(
        "relative grid size-[0.95em] place-items-center overflow-hidden rounded-[0.24em] shadow-[0_0.14em_0.3em_-0.1em_rgb(34_22_28/0.45)] ring-[0.03em]",
        className,
      )}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/35 to-transparent" />
      {children}
    </span>
  );
}

/** The Roblox logo shape (tilted square with a square hole). */
function RobloxMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M4 0h92a4 4 0 0 1 4 4v92a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Zm33 37v26h26V37H37Z"
      />
    </svg>
  );
}

/** Tilted speech bubble above the cards, its tail pointing down at them. */
function Bubble({
  children,
  delay,
  rotate,
  className,
}: {
  children: ReactNode;
  delay: number;
  rotate: number;
  className: string;
}) {
  return (
    <p
      className={cn(
        "hero-bubble",
        "relative min-w-0 rounded-full px-3 py-1.5 text-[11px] font-semibold sm:px-4 sm:py-2 sm:text-sm",
        className,
      )}
      style={{ transform: `rotate(${rotate}deg)`, animationDelay: `${delay}s` }}
    >
      <span
        aria-hidden="true"
        className="absolute -bottom-1 left-1/2 size-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-inherit"
      />
      <span className="relative block truncate">{children}</span>
    </p>
  );
}

/**
 * "Order completed" card in the fan (same layout as the MOSHERBLOX order card, in pink): logo,
 * order date and "Berhasil" badge; product + masked buyer; the Robux received; the three steps.
 * Always a white card with fixed colours (also in dark mode). Sizes in em → scales with the card.
 */
function FanOrderCard({ card }: { card: RecentDelivery }) {
  const { locale, dict } = useI18n();
  const copy = dict.hero.card;
  const { product, progress } = dict.hero.cards[card.method];
  return (
    <div className="size-full text-[length:calc(var(--card-w)/16)]">
      <div className="relative flex size-full flex-col rounded-[1.7em] bg-snow p-[1.15em] text-coal shadow-[0_1.8em_3.2em_-1.4em_rgb(118_29_63/0.5)] ring-1 ring-[#ffe1eb] transition-transform duration-300 hover:-translate-y-0.5">
        <div className="flex items-center gap-[0.6em]">
          <Image src={logo} alt="" draggable={false} className="h-[2.3em] w-auto shrink-0" sizes="80px" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[0.72em] text-[#8a6b78]">{copy.order}</p>
            <p className="truncate text-[0.9em] font-bold">
              {card.finishedAt ? formatFinished(card.finishedAt, locale, false) : copy.sample}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-[0.3em] rounded-full bg-[#ffe3ec] px-[0.6em] py-[0.3em] text-[0.7em] font-semibold text-[#b3245a]">
            <BadgeCheck className="size-[1.15em]" />
            {copy.success}
          </span>
        </div>

        <div className="mt-[0.8em] flex items-center gap-[0.65em] rounded-[1em] bg-[#fff0f5] p-[0.55em]">
          {card.avatarUrl ? (
            // Roblox CDN headshot (allowed in the CSP).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={card.avatarUrl}
              alt=""
              draggable={false}
              className="size-[2.7em] shrink-0 rounded-[0.7em] bg-snow"
            />
          ) : (
            <ProductArt
              icon="coins"
              accent={ROBUX_ACCENT}
              className="grid size-[2.7em] shrink-0 place-items-center rounded-[0.7em]"
              iconClassName="relative size-[1.2em] text-snow"
            />
          )}
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[0.82em] font-bold">{product}</p>
            <p className="mt-[0.2em] flex items-center gap-[0.3em] text-[0.75em] text-[#8a6b78]">
              <UserRound className="size-[1em] shrink-0" />
              <span className="truncate">{card.name}</span>
            </p>
          </div>
        </div>

        <div className="mt-[0.7em] flex flex-1 flex-col items-center justify-center rounded-[1em] bg-linear-to-b from-[#fff7fa] to-[#fff0f5] py-[0.6em] ring-1 ring-[#ffd6e4]">
          <p className="text-[0.62em] font-bold tracking-[0.16em] text-[#cf2f69] uppercase">{copy.youReceived}</p>
          <p className="mt-[0.25em] flex items-center gap-[0.3em] text-[2.2em] leading-none font-extrabold tracking-tight tabular-nums">
            <RobuxIcon className="size-[0.8em]" />
            {formatNumber(card.robux, locale)}
          </p>
          <p className="mt-[0.2em] text-[0.7em] text-[#8a6b78]">Robux</p>
        </div>

        <ul className="mt-[0.75em] grid gap-[0.35em]">
          {progress.map((label) => (
            <li key={label} className="flex items-center gap-[0.45em] text-[0.74em]">
              <CheckCircle2 className="size-[1.25em] shrink-0 text-[#e0457b]" />
              <span className="truncate">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** "26 Nov 2026" (or "26 Nov"), in Jakarta time (same on server and browser). */
function formatFinished(iso: string, locale: string, withYear = true) {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" as const } : {}),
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
