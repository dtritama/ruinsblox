"use client";

import { Crown } from "lucide-react";
import { m } from "motion/react";
import { useId, useState, type KeyboardEvent } from "react";

import { RobuxIcon } from "@/components/ui/robux-icon";
import { formatNumber, interpolate } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import {
  LEADERBOARD_CATEGORIES,
  type Leaderboard,
  type LeaderboardCategory,
  type LeaderboardEntry,
} from "@/lib/leaderboard";

/** Podium order left → right: 2nd, 1st, 3rd. Heights are the step blocks (rem). */
const PODIUM = [
  { rank: 2, step: "h-24 sm:h-32 lg:h-36", delay: 0.08 },
  { rank: 1, step: "h-32 sm:h-44 lg:h-48", delay: 0 },
  { rank: 3, step: "h-16 sm:h-24 lg:h-28", delay: 0.16 },
] as const;

/**
 * Category tabs (a real ARIA tablist, arrow keys move between tabs), then the top three on a
 * podium (blocks grow up when a tab opens) and ranks 4–10 as a plain list beside it.
 */
export function LeaderboardTabs({ data }: { data: Leaderboard }) {
  const { locale, dict } = useI18n();
  const t = dict.leaderboard;
  const baseId = useId();
  const firstWithData = LEADERBOARD_CATEGORIES.find((category) => data[category].length > 0) ?? "robux";
  const [active, setActive] = useState<LeaderboardCategory>(firstWithData);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = LEADERBOARD_CATEGORIES.indexOf(active);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = LEADERBOARD_CATEGORIES[(index + step + LEADERBOARD_CATEGORIES.length) % LEADERBOARD_CATEGORIES.length];
    setActive(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  const entries = data[active];
  const rest = entries.filter((entry) => entry.rank > 3);
  const value = (entry: LeaderboardEntry) => interpolate(t.units[active], { count: formatNumber(entry.value, locale) });

  return (
    <div>
      <div role="tablist" aria-label={t.tabsLabel} className="flex gap-6 border-b border-brand-100 sm:gap-8">
        {LEADERBOARD_CATEGORIES.map((category) => (
          <button
            key={category}
            id={`${baseId}-tab-${category}`}
            type="button"
            role="tab"
            aria-selected={active === category}
            aria-controls={`${baseId}-panel`}
            tabIndex={active === category ? 0 : -1}
            onClick={() => setActive(category)}
            onKeyDown={onKeyDown}
            className={cn(
              "relative -mb-px min-h-11 text-sm font-semibold transition-colors sm:text-base",
              "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-brand-500 after:transition-transform after:duration-300",
              active === category
                ? "text-ink-900 after:scale-x-100"
                : "text-ink-500 after:scale-x-0 hover:text-ink-900",
            )}
          >
            {t.tabs[category]}
            <span className="ml-1.5 text-xs font-medium text-ink-300 tabular-nums">{data[category].length}</span>
          </button>
        ))}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active}`}
        className={cn(
          "mt-10 grid gap-10",
          rest.length > 0 && "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14",
        )}
      >
        {entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-500">{t.empty}</p>
        ) : (
          <>
            {/* Top three */}
            <ol
              className={cn(
                "grid grid-cols-3 items-end gap-2 self-end sm:gap-3",
                rest.length === 0 && "mx-auto w-full max-w-2xl",
              )}
            >
              {PODIUM.map(({ rank, step, delay }) => {
                const entry = entries.find((item) => item.rank === rank);
                const first = rank === 1;
                return (
                  <li key={`${active}-${rank}`} className={cn("flex min-w-0 flex-col items-center")}>
                    {entry ? (
                      <m.div
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: delay + 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="flex w-full min-w-0 flex-col items-center px-1 text-center"
                      >
                        {first ? <Crown className="mb-1 size-5 text-brand-500" aria-hidden="true" /> : null}
                        <Avatar entry={entry} className={first ? "size-16 sm:size-20" : "size-12 sm:size-16"} />
                        <span className="mt-2 w-full truncate text-sm font-semibold text-ink-900 sm:text-base">
                          {entry.name}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-ink-500 tabular-nums sm:text-sm">
                          {active === "robux" ? <RobuxIcon className="size-3.5" aria-hidden="true" /> : null}
                          {value(entry)}
                        </span>
                      </m.div>
                    ) : null}
                    <m.div
                      aria-hidden="true"
                      initial={{ scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
                      className={cn(
                        "mt-3 flex w-full origin-bottom justify-center rounded-t-2xl pt-2 sm:rounded-t-3xl sm:pt-3",
                        step,
                        first ? "bg-brand-400 text-coal" : "bg-brand-100 text-brand-700",
                        !entry && "opacity-40",
                      )}
                    >
                      <span className="text-4xl leading-none font-bold tracking-tight tabular-nums sm:text-6xl">
                        {rank}
                      </span>
                    </m.div>
                    {entry ? <span className="sr-only">{interpolate(t.rank, { rank })}</span> : null}
                  </li>
                );
              })}
            </ol>

            {/* Ranks 4–10 */}
            {rest.length > 0 ? (
              <ol start={4} className="divide-y divide-brand-100 self-start border-y border-brand-100">
                {rest.map((entry, index) => (
                  <m.li
                    key={`${active}-${entry.rank}`}
                    initial={{ opacity: 0, x: 8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: 0.25 + index * 0.04 }}
                    className="flex min-w-0 items-center gap-4 py-3"
                  >
                    <span
                      aria-label={interpolate(t.rank, { rank: entry.rank })}
                      className="w-6 shrink-0 text-sm font-semibold text-ink-300 tabular-nums"
                    >
                      {String(entry.rank).padStart(2, "0")}
                    </span>
                    <Avatar entry={entry} className="size-9" />
                    <span className="min-w-0 flex-1 truncate font-medium text-ink-900">{entry.name}</span>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-ink-900 tabular-nums">
                      {active === "robux" ? <RobuxIcon className="size-3.5" aria-hidden="true" /> : null}
                      {value(entry)}
                    </span>
                  </m.li>
                ))}
              </ol>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function Avatar({ entry, className }: { entry: LeaderboardEntry; className: string }) {
  return entry.avatarUrl ? (
    // Roblox CDN headshot (allowed in the CSP).
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={entry.avatarUrl}
      alt=""
      width={80}
      height={80}
      loading="lazy"
      className={cn("shrink-0 rounded-full bg-brand-50 ring-1 ring-brand-100", className)}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-brand-50 font-bold text-brand-700 ring-1 ring-brand-100",
        className,
      )}
    >
      {entry.name.charAt(0).toUpperCase()}
    </span>
  );
}
