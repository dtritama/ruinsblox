import { cn } from "@/lib/utils";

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

/**
 * A big soft cloud made of overlapping puffs, drifting slowly (decoration). White on the hero's pink
 * sky, `tone="pink"` on white pages (/robux).
 */
export function CloudBank({
  className,
  flip = false,
  low = false,
  tone = "white",
}: {
  className?: string;
  flip?: boolean;
  low?: boolean;
  /** white = hero (on the pink sky); pink = on white pages. */
  tone?: "white" | "pink";
}) {
  const puffs = low ? LOW_PUFFS : TALL_PUFFS;
  return (
    <span
      className={cn(
        "absolute block animate-cloud",
        tone === "white"
          ? "[--puff:rgb(255_255_255)] dark:[--puff:rgb(255_236_244/0.07)]"
          : "[--puff:rgb(252_208_224/0.75)] dark:[--puff:rgb(247_116_160/0.09)]",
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
