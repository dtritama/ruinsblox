"use client";

import {
  animate,
  m,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { ArrowRight, BadgeCheck, CheckCircle2, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { useStoreSettings } from "@/components/providers/settings-provider";
import { ProductArt } from "@/components/ui/product-art";
import { RobuxIcon } from "@/components/ui/robux-icon";
import { localeHref } from "@/i18n/config";
import { formatNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";
import { SAMPLE_DELIVERIES, type RecentDeliveries, type RecentDelivery } from "@/lib/recent-deliveries";
import { cn } from "@/lib/utils";

import logoLight from "@/components/ui/logo-assets/ruinsblox-light.png";

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring", stiffness: 140, damping: 16 } as const;
const ROBUX_ACCENT = ["#ffa3c1", "#cf2f69"] as const;
/** Auto-advance: one card every this many ms (paused on hover, while dragging, off screen). */
const AUTO_MS = 3200;

/**
 * Home hero: a pink sky with big white clouds, a bracketed status label, a
 * two-line headline, one line of text and two pill buttons. Below it, real "order completed"
 * cards stand on a big wheel with a tick-mark dial: the wheel turns one card at a time by itself
 * and can be dragged left / right. The wheel is decoration (hidden from screen readers).
 */
export function Hero({ deliveries }: { deliveries: RecentDeliveries }) {
  const { locale, dict } = useI18n();
  const { storeOpen } = useStoreSettings();
  const hero = dict.hero;
  const reduce = useReducedMotion();
  // Latest real completed orders (both methods), newest first; samples while there are none yet.
  const real = [...deliveries["send-username"], ...deliveries.gamepass].sort((a, b) =>
    (b.finishedAt ?? "").localeCompare(a.finishedAt ?? ""),
  );
  const pool = real.length > 0 ? real : [...SAMPLE_DELIVERIES["send-username"], ...SAMPLE_DELIVERIES.gamepass];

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
      className="relative isolate flex min-h-svh flex-col overflow-hidden pt-28 sm:pt-32"
    >
      <Sky />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        {/* Small floating Robux / Roblox tiles beside the headline (wide screens only). */}
        <span aria-hidden="true" className="absolute top-[42%] left-0 hidden text-[4.5rem] lg:block xl:-left-10">
          <Float delay={0.6} reduce={reduce} from={{ x: -40, rotate: -40 }} rotate={-12}>
            <Tile className="bg-linear-to-br from-[#3a2b32] to-coal ring-white/10">
              <RobuxIcon className="size-[0.55em]" />
            </Tile>
          </Float>
        </span>
        <span aria-hidden="true" className="absolute top-[18%] right-0 hidden text-[4rem] lg:block xl:-right-8">
          <Float delay={0.75} reduce={reduce} from={{ x: 40, rotate: 40 }} rotate={12} duration={5.6}>
            <Tile className="bg-linear-to-br from-brand-300 to-brand-500 ring-white/70 dark:ring-white/20">
              <RobloxMark className="size-[0.52em] rotate-[14deg] text-snow" />
            </Tile>
          </Float>
        </span>

        <m.p
          {...enter(0)}
          className="inline-flex items-center gap-2 text-[0.66rem] font-medium tracking-[0.1em] whitespace-nowrap text-ink-700 uppercase sm:gap-3 sm:text-[0.8rem] sm:tracking-[0.16em]"
        >
          <Bracket />
          <span className="inline-flex items-center gap-2">
            <span className="relative flex size-2 items-center justify-center">
              <span
                className={cn(
                  "absolute inset-0 rounded-full motion-safe:animate-ping",
                  storeOpen ? "bg-brand-400/70" : "bg-blush-400/70",
                )}
              />
              <span className={cn("relative size-2 rounded-full", storeOpen ? "bg-brand-500" : "bg-blush-500")} />
            </span>
            {storeOpen ? hero.statusOpen : hero.statusClosed}
          </span>
          <Bracket flip />
        </m.p>

        <h1
          id="hero-title"
          className="mt-5 text-[2.4rem] leading-[1.02] font-medium! tracking-[-0.045em]! text-balance text-ink-900 sm:text-6xl lg:text-[4.25rem]"
        >
          <Line delay={0.1} reduce={reduce}>
            {hero.lines[0]}
          </Line>{" "}
          <Line delay={0.2} reduce={reduce}>
            {hero.lines[1]} <span className="text-brand-500">{hero.highlight}</span>
          </Line>
        </h1>

        <m.p {...enter(0.45)} className="mt-5 max-w-xl text-base text-pretty text-ink-500 sm:text-lg">
          {hero.description}
        </m.p>

        <m.div {...enter(0.6)} className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#robux"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-coal px-6 text-sm font-semibold text-snow shadow-[0_14px_30px_-14px_rgb(34_22_28/0.7)] transition-[transform,background-color] duration-200 hover:-translate-y-px hover:bg-coal-700 active:translate-y-0 active:scale-[0.97] dark:bg-brand-400 dark:text-coal dark:hover:bg-brand-300"
          >
            {hero.cta}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
          <Link
            href={localeHref(locale, "/check-order")}
            className="inline-flex h-12 items-center rounded-full border border-ink-900/25 bg-white/50 px-6 text-sm font-semibold text-ink-900 backdrop-blur transition-[transform,background-color,border-color] duration-200 hover:-translate-y-px hover:border-ink-900/50 hover:bg-white active:translate-y-0 active:scale-[0.97]"
          >
            {hero.secondary}
          </Link>
        </m.div>
      </div>

      <CardWheel pool={pool} reduce={reduce} />
    </section>
  );
}

/** "(" / ")" drawn as a thin bracket, like a quote mark around the label. */
function Bracket({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 8 24"
      className={cn("text-ink-400 h-5 w-2", flip && "-scale-x-100")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <path d="M6.5 1.5C3 5 1.5 8.5 1.5 12s1.5 7 5 10.5" />
    </svg>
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
      {/* Low clouds rising behind the card wheel. */}
      <CloudBank low className="bottom-[2%] -left-[10rem] w-[38rem] [animation-delay:-4s] lg:w-[52rem]" />
      <CloudBank low flip className="-right-[10rem] bottom-[6%] w-[38rem] [animation-delay:-13s] lg:w-[52rem]" />
    </div>
  );
}

/** Puffs of one cloud bank: [left %, top %, size % of the bank width]. Tall wall bulging right. */
const TALL_PUFFS = [
  [0, 0, 46],
  [14, 6, 42],
  [26, 15, 38],
  [16, 22, 50],
  [34, 30, 40],
  [6, 34, 56],
  [28, 42, 46],
  [12, 50, 58],
  [38, 56, 40],
  [0, 62, 64],
  [26, 68, 54],
  [44, 76, 44],
  [8, 80, 66],
] as const;
/** Wide, low bank (along the bottom). */
const LOW_PUFFS = [
  [0, 30, 34],
  [18, 14, 36],
  [36, 22, 30],
  [50, 34, 28],
  [8, 46, 40],
  [30, 44, 38],
  [56, 52, 30],
  [70, 60, 26],
] as const;

/** A big soft cloud made of overlapping white puffs, drifting slowly. */
function CloudBank({ className, flip = false, low = false }: { className?: string; flip?: boolean; low?: boolean }) {
  const puffs = low ? LOW_PUFFS : TALL_PUFFS;
  return (
    <span
      className={cn(
        "absolute block animate-cloud [--puff:rgb(255_255_255)] dark:[--puff:rgb(255_236_244/0.07)]",
        low ? "aspect-[2.6]" : "aspect-[0.75]",
        className,
      )}
    >
      <span className={cn("absolute inset-0 block", flip && "-scale-x-100")}>
        {puffs.map(([left, top, size], index) => (
          <span
            key={index}
            className="absolute aspect-square rounded-full bg-[radial-gradient(closest-side,var(--puff)_68%,transparent)]"
            style={{ left: `${left}%`, top: `${top}%`, width: `${size}%` }}
          />
        ))}
      </span>
    </span>
  );
}

/** One headline line: rises out of a mask on load. */
function Line({ children, delay, reduce }: { children: ReactNode; delay: number; reduce: boolean | null }) {
  return (
    <span className="block overflow-hidden pt-[0.04em] pb-[0.1em]">
      <m.span
        initial={reduce ? false : { y: "110%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.95, delay, ease: EASE }}
        className="inline-block"
      >
        {children}
      </m.span>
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
  duration = 5,
}: {
  children: ReactNode;
  delay: number;
  reduce: boolean | null;
  from: { x?: number; y?: number; rotate?: number };
  rotate: number;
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
        animate={reduce ? undefined : { y: ["0em", "-0.08em", "0em"] }}
        transition={{ duration, repeat: Infinity, ease: "easeInOut", delay: delay + 1 }}
      >
        {children}
      </m.span>
    </m.span>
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

/* ------------------------------------------------------------------------------------------------
 * The card wheel
 * ---------------------------------------------------------------------------------------------- */

/** Wheel size for a stage width: radius, card width and how many cards fill the full circle. */
function wheelSize(width: number) {
  const cardW = width < 640 ? 184 : width < 1024 ? 210 : 236;
  const radius = Math.round(Math.min(Math.max(width * 0.52, 360), 760));
  // Cards sit about 1.35 card widths apart along the rim; the count must close the circle.
  const count = Math.max(8, Math.round((2 * Math.PI * radius) / (cardW * 1.35)));
  return { cardW, cardH: Math.round(cardW * 1.3), radius, count, step: 360 / count };
}

/** Angle wrapped into -180…180. */
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

function CardWheel({ pool, reduce }: { pool: RecentDelivery[]; reduce: boolean | null }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1280);
  const { cardW, cardH, radius, count, step } = wheelSize(width);
  const angle = useMotionValue(0);
  const inView = useInView(stageRef, { margin: "-10% 0px" });
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Measure the stage so the wheel fits phones and wide screens.
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry!.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const snapTo = (target: number, velocity = 0) => {
    const snapped = Math.round(target / step) * step;
    animate(angle, snapped, reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 20, velocity });
  };

  // Auto-advance: the next card on the right moves to the centre.
  useEffect(() => {
    if (reduce || !inView || hovered || dragging) return;
    const timer = window.setInterval(() => snapTo(angle.get() - step), AUTO_MS);
    return () => window.clearInterval(timer);
    // snapTo only reads refs / current values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, inView, hovered, dragging, step]);

  // Dragging moves the rim with the pointer (px → degrees along the rim).
  const degPerPx = 180 / (Math.PI * radius);
  const onPan = (_: PointerEvent, info: PanInfo) => angle.set(angle.get() + info.delta.x * degPerPx);
  const onPanEnd = (_: PointerEvent, info: PanInfo) => {
    setDragging(false);
    const fling = info.velocity.x * degPerPx;
    snapTo(angle.get() + fling * 0.25, fling);
  };

  const cards = Array.from({ length: count }, (_, index) => pool[index % pool.length]!);
  const dialRadius = Math.max(radius - cardH - 28, Math.round(radius * 0.45));
  const stageH = cardH + Math.round(radius * 0.22);

  return (
    <m.div
      ref={stageRef}
      aria-hidden="true"
      initial={reduce ? false : { opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.5, ease: EASE }}
      onPanStart={() => setDragging(true)}
      onPan={onPan}
      onPanEnd={onPanEnd}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="relative mt-10 w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:mt-12"
      style={{ height: stageH }}
    >
      {/* Dial: a soft white disc with tick marks that turns with the cards. */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.95)_80%,rgb(255_255_255/0.6)_96%,transparent)] dark:bg-[radial-gradient(closest-side,rgb(255_255_255/0.05)_80%,transparent)]"
        style={{ top: radius - dialRadius, width: dialRadius * 2, height: dialRadius * 2 }}
      >
        <Ticks angle={angle} radius={dialRadius} />
      </div>

      {cards.map((card, index) => (
        <WheelCard
          key={index}
          card={card}
          base={index * step}
          angle={angle}
          radius={radius}
          cardW={cardW}
          cardH={cardH}
          step={step}
        />
      ))}

      {/* Fade the lower rim into the page. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-white via-white/80 to-transparent dark:from-(--page-bg) dark:via-(--page-bg)/80" />
    </m.div>
  );
}

/** Tick marks around the dial's rim (every 3°, a longer one every 15°). */
function Ticks({ angle, radius }: { angle: MotionValue<number>; radius: number }) {
  const size = radius * 2;
  const ticks = Array.from({ length: 120 }, (_, index) => index * 3);
  return (
    <m.svg
      viewBox={`0 0 ${size} ${size}`}
      className="absolute inset-0 size-full text-ink-900/35 dark:text-white/25"
      style={{ rotate: angle }}
    >
      {ticks.map((deg) => {
        const long = deg % 15 === 0;
        return (
          <line
            key={deg}
            x1={radius}
            y1={6}
            x2={radius}
            y2={long ? 22 : 15}
            stroke="currentColor"
            strokeWidth={long ? 1.6 : 1.1}
            strokeLinecap="round"
            transform={`rotate(${deg} ${radius} ${radius})`}
          />
        );
      })}
    </m.svg>
  );
}

/** One card on the rim: rotated around the wheel's centre, fading out towards the sides. */
function WheelCard({
  card,
  base,
  angle,
  radius,
  cardW,
  cardH,
  step,
}: {
  card: RecentDelivery;
  base: number;
  angle: MotionValue<number>;
  radius: number;
  cardW: number;
  cardH: number;
  step: number;
}) {
  const rotate = useTransform(angle, (value) => wrap(base + value));
  const opacity = useTransform(rotate, (deg) => Math.max(0, Math.min(1, (step * 2.6 - Math.abs(deg)) / step)));
  const zIndex = useTransform(rotate, (deg) => 100 - Math.round(Math.abs(deg)));
  return (
    <m.div
      className="absolute top-0 left-1/2"
      style={{
        width: cardW,
        height: cardH,
        marginLeft: -cardW / 2,
        rotate,
        opacity,
        zIndex,
        transformOrigin: `50% ${radius}px`,
        fontSize: cardW / 16,
      }}
    >
      <WheelOrderCard card={card} />
    </m.div>
  );
}

/**
 * "Order completed" card on the wheel (same layout as the MOSHERBLOX order card, in pink): logo,
 * order date and "Berhasil" badge; product + masked buyer; the Robux received; the three steps.
 * Always a white card with fixed colours (also in dark mode). Sizes in em → scales with the card.
 */
function WheelOrderCard({ card }: { card: RecentDelivery }) {
  const { locale, dict } = useI18n();
  const copy = dict.hero.card;
  const { product, progress } = dict.hero.cards[card.method];
  return (
    <div className="relative size-full">
      {/* A second card peeking out behind, like a small stack. */}
      <span className="absolute inset-0 translate-x-[0.5em] translate-y-[0.6em] rotate-[3deg] rounded-[1.7em] bg-[#fff3f7] shadow-[0_1em_2em_-1.2em_rgb(118_29_63/0.4)] ring-1 ring-[#ffd6e4]" />
      <div className="relative flex size-full flex-col rounded-[1.7em] bg-snow p-[1.15em] text-coal shadow-[0_1.8em_3.2em_-1.4em_rgb(118_29_63/0.5)] ring-1 ring-[#ffe1eb] transition-transform duration-300 hover:-translate-y-0.5">
        <div className="flex items-center gap-[0.6em]">
          <Image src={logoLight} alt="" draggable={false} className="h-[1.85em] w-auto shrink-0" sizes="80px" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[0.72em] text-[#8a6b78]">{copy.order}</p>
            <p className="truncate text-[0.9em] font-bold">
              {card.finishedAt ? formatFinished(card.finishedAt, locale) : copy.sample}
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
