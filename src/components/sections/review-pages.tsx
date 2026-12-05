"use client";

import { AnimatePresence, m } from "motion/react";
import { ArrowLeft, ArrowRight, BadgeCheck, Loader2, Star } from "lucide-react";
import { useRef, useState, type TouchEvent } from "react";

import { intlLocales } from "@/i18n/config";
import { interpolate } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import type { PublicReview } from "@/server/reviews";

/** Shorter swipes are taps or scrolling. */
const SWIPE = 60;

/**
 * The reviews, one page at a time: page 1 comes with the page, the others load when asked for (or on
 * hover) and stay in memory. Plain quotes on hairlines in two columns. They slide in from the side you are heading to; phones can swipe too.
 */
export function ReviewPages({ first, pages: initialPages }: { first: PublicReview[]; pages: number }) {
  const { dict } = useI18n();
  const t = dict.reviews;
  const [loaded, setLoaded] = useState<Record<number, PublicReview[]>>({ 1: first });
  const [pages, setPages] = useState(initialPages);
  const [view, setView] = useState({ page: 1, direction: 1 });
  const [loading, setLoading] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const requests = useRef(new Map<number, Promise<PublicReview[]>>());
  /** The page asked for last: a slow, older answer never wins. */
  const wanted = useRef(1);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const load = (page: number) => {
    if (loaded[page]) return Promise.resolve(loaded[page]);
    const running = requests.current.get(page);
    if (running) return running;
    const request = fetch(`/api/reviews?page=${page}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as { items: PublicReview[]; pages: number };
        setLoaded((prev) => ({ ...prev, [page]: data.items }));
        setPages(data.pages);
        return data.items;
      })
      .finally(() => requests.current.delete(page));
    requests.current.set(page, request);
    return request;
  };

  const go = async (page: number) => {
    if (page < 1 || page > pages || (page === view.page && loading === null)) return;
    wanted.current = page;
    setFailed(false);
    try {
      if (!loaded[page]) setLoading(page);
      await load(page);
      if (wanted.current !== page) return;
      setView((prev) => ({ page, direction: page >= prev.page ? 1 : -1 }));
      // Phones: the cards are taller than the screen, so start the new page at its first card.
      const top = topRef.current;
      if (top && top.getBoundingClientRect().top < 0) {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        top.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
      }
    } catch {
      if (wanted.current === page) setFailed(true);
    } finally {
      if (wanted.current === page) setLoading(null);
    }
  };
  const preload = (page: number) => {
    if (page >= 1 && page <= pages) load(page).catch(() => undefined);
  };

  const onTouchEnd = (event: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy) * 2) return;
    void go(view.page + (dx < 0 ? 1 : -1));
  };

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div
        // The cards that slide out sideways must not widen the page; room for their shadow.
        className="-m-2 overflow-x-clip p-2"
        onTouchStart={(event) => {
          const point = event.touches[0];
          touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => (touch.current = null)}
      >
        <AnimatePresence mode="wait" initial={false} custom={view.direction}>
          <m.ul
            key={view.page}
            custom={view.direction}
            variants={list}
            initial="enter"
            animate="show"
            exit="exit"
            aria-busy={loading !== null}
            className={cn(
              "grid grid-cols-[minmax(0,1fr)] gap-x-10 border-b border-brand-100 transition-[filter] duration-300 sm:grid-cols-2",
              loading !== null && "blur-[2px]",
            )}
          >
            {(loaded[view.page] ?? []).map((review) => (
              <m.li key={review.id} variants={card} custom={view.direction} className="border-t border-brand-100">
                <ReviewQuote review={review} />
              </m.li>
            ))}
          </m.ul>
        </AnimatePresence>
      </div>

      {pages > 1 ? (
        <Pager page={view.page} pages={pages} loading={loading} onGo={(page) => void go(page)} onPreload={preload} />
      ) : null}
      {failed ? (
        <p role="alert" className="mt-3 text-center text-sm text-blush-700">
          {t.pager.failed}
        </p>
      ) : null}
    </div>
  );
}

const list = {
  enter: {},
  show: { transition: { staggerChildren: 0.045 } },
  exit: (direction: number) => ({ opacity: 0, x: -32 * direction, transition: { duration: 0.18 } }),
};
const card = {
  enter: (direction: number) => ({ opacity: 0, x: 40 * direction }),
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
};

function Pager({
  page,
  pages,
  loading,
  onGo,
  onPreload,
}: {
  page: number;
  pages: number;
  loading: number | null;
  onGo: (page: number) => void;
  onPreload: (page: number) => void;
}) {
  const { dict } = useI18n();
  const t = dict.reviews.pager;
  const current = loading ?? page;

  const arrow = (target: number, label: string, Icon: typeof ArrowLeft) => {
    const off = target < 1 || target > pages;
    return (
      <button
        type="button"
        aria-label={label}
        aria-disabled={off}
        onClick={() => !off && onGo(target)}
        onPointerEnter={() => onPreload(target)}
        onFocus={() => onPreload(target)}
        className="group grid size-12 shrink-0 place-items-center rounded-full bg-coal text-snow transition-[background-color,transform,opacity] hover:bg-brand-600 active:scale-90 aria-disabled:pointer-events-none aria-disabled:bg-brand-100 aria-disabled:text-ink-300 dark:bg-brand-400 dark:text-coal dark:hover:bg-brand-300"
      >
        {loading === target ? (
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <Icon
            aria-hidden="true"
            className={cn(
              "size-5 transition-transform duration-200",
              target < current ? "group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5",
            )}
          />
        )}
      </button>
    );
  };

  return (
    <nav aria-label={t.label} className="mt-8 flex items-center justify-between gap-4">
      <p role="status" className="text-sm font-medium text-ink-500 tabular-nums">
        <span className="sr-only">{interpolate(t.position, { page, pages })}</span>
        <span aria-hidden="true">
          <span className="text-ink-900">{String(current).padStart(2, "0")}</span> / {String(pages).padStart(2, "0")}
        </span>
      </p>
      {/* Progress through the pages. */}
      <span aria-hidden="true" className="relative h-0.5 max-w-48 flex-1 overflow-hidden rounded-full bg-brand-100">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-brand-500 transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${(current / pages) * 100}%` }}
        />
      </span>
      <div className="flex gap-2">
        {arrow(current - 1, t.prev, ArrowLeft)}
        {arrow(current + 1, t.next, ArrowRight)}
      </div>
    </nav>
  );
}

/** Five stars, filled up to `rating` (decoration; give the rating as text next to it). */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span aria-hidden="true" className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={cn(className, value <= rating ? "fill-brand-400 text-brand-400" : "text-brand-200")}
        />
      ))}
    </span>
  );
}

function ReviewQuote({ review }: { review: PublicReview }) {
  const { locale, dict } = useI18n();
  const t = dict.reviews;
  const date = new Intl.DateTimeFormat(intlLocales[locale], { dateStyle: "medium", timeZone: "Asia/Jakarta" });
  return (
    <figure className="flex h-full flex-col py-6">
      <span role="img" aria-label={interpolate(t.stars, { count: review.rating })} className="w-fit">
        <Stars rating={review.rating} className="size-3.5" />
      </span>
      <blockquote className="mt-3 text-base leading-relaxed break-words whitespace-pre-line text-ink-900">
        <span aria-hidden="true" className="text-brand-500">
          &ldquo;
        </span>
        {review.body}
        <span aria-hidden="true" className="text-brand-500">
          &rdquo;
        </span>
      </blockquote>
      <figcaption className="mt-auto flex min-w-0 items-center gap-3 pt-5">
        {review.avatarUrl ? (
          // Roblox CDN headshot (allowed in the CSP).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={review.avatarUrl}
            alt=""
            width={40}
            height={40}
            loading="lazy"
            className="size-9 shrink-0 rounded-full bg-brand-50 ring-1 ring-brand-100"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700 ring-1 ring-brand-100"
          >
            {review.name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          <span className="flex items-center gap-1 text-sm font-semibold text-ink-900">
            <span className="truncate">{review.name}</span>
            <BadgeCheck className="size-4 shrink-0 text-brand-500" aria-hidden="true" />
            <span className="sr-only">{t.verified}</span>
          </span>
          {/* Server and browser may word the month differently. */}
          <span className="block truncate text-xs text-ink-500" suppressHydrationWarning>
            {review.item[locale]} · {date.format(new Date(review.createdAt))}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
