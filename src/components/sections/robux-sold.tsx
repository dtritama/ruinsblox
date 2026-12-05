"use client";

import { useEffect, useRef, useState } from "react";

import { RobuxIcon } from "@/components/ui/robux-icon";
import { formatNumber, interpolate } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";

const DURATION_MS = 1600;

/** Counts up to `value` the first time it is on screen; the final number at once under reduced motion. */
function useCountUp(value: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min(1, Math.max(0, (now - start) / DURATION_MS));
          setShown(Math.round(value * (1 - (1 - progress) ** 4)));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      setShown(value);
    };
  }, [value]);
  return { ref, shown };
}

/** All-time Robux sold (completed orders): a counting number set beside the leaderboard heading. */
export function RobuxSold({ total, orders }: { total: number; orders: number }) {
  const { locale, dict } = useI18n();
  const t = dict.leaderboard.sold;
  const { ref, shown } = useCountUp(total);
  return (
    <div ref={ref} className="shrink-0 border-l-2 border-brand-400 pl-5 lg:max-w-xs">
      <p className="text-sm font-medium text-ink-500">{t.label}</p>
      {/* Screen readers get the real number, not the counting. */}
      <p className="mt-1 flex items-center gap-2.5">
        <span className="sr-only">{formatNumber(total, locale)} Robux</span>
        <RobuxIcon aria-hidden="true" className="size-8 shrink-0 sm:size-10" />
        <span
          aria-hidden="true"
          className="text-5xl leading-none font-bold tracking-[-0.04em] text-ink-900 tabular-nums sm:text-6xl"
        >
          {formatNumber(shown, locale)}
        </span>
      </p>
      <p className="mt-2 text-sm text-ink-500">{interpolate(t.orders, { count: formatNumber(orders, locale) })}</p>
    </div>
  );
}
