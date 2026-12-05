import { Apple, Crown, Egg, Gem, Gift, House, Sparkles, Sprout, Sword, Target, type LucideProps } from "lucide-react";

import { RobloxPlusIcon } from "@/components/ui/roblox-plus-icon";
import { RobuxIcon } from "@/components/ui/robux-icon";
import type { ComponentType } from "react";

import { cn } from "@/lib/utils";
import type { ProductIcon as ProductIconName } from "@/types";

const ICONS: Record<ProductIconName, ComponentType<LucideProps>> = {
  coins: RobuxIcon,
  robloxPlus: RobloxPlusIcon,
  crown: Crown,
  gift: Gift,
  apple: Apple,
  sprout: Sprout,
  egg: Egg,
  gem: Gem,
  sparkles: Sparkles,
  sword: Sword,
  house: House,
  target: Target,
};

export function ProductIcon({ name, ...props }: { name: ProductIconName } & LucideProps) {
  const Icon = ICONS[name];
  return <Icon aria-hidden="true" {...props} />;
}

/**
 * Soft gradient cover art generated from the product's accent colours — no external images needed.
 * With `image` (an own cover uploaded in /admin/products) the picture fills the frame instead.
 */
export function ProductArt({
  icon,
  accent,
  image,
  className,
  iconClassName,
}: {
  icon: ProductIconName;
  accent: readonly [string, string];
  image?: string;
  className?: string;
  iconClassName?: string;
}) {
  if (image) {
    return (
      <div className={cn("relative isolate overflow-hidden bg-brand-50", className)}>
        {/* Own upload from the admin, served by this site (decoration: the name is shown next to it). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }
  return (
    <div
      className={cn("relative isolate overflow-hidden", className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${accent[0]}, ${accent[1]})` }}
    >
      {/* Soft "blox" pattern */}
      <div
        aria-hidden="true"
        className="absolute inset-0 [background-image:radial-gradient(rgb(255_255_255/0.9)_1.5px,transparent_1.5px)] [background-size:18px_18px] opacity-30"
      />
      <div aria-hidden="true" className="absolute -right-6 -bottom-6 size-24 rotate-12 rounded-3xl bg-white/20" />
      <div aria-hidden="true" className="absolute -top-4 -left-4 size-14 -rotate-12 rounded-2xl bg-white/20" />
      <ProductIcon
        name={icon}
        className={iconClassName ?? "relative size-10 text-snow drop-shadow-md"}
        strokeWidth={1.75}
      />
    </div>
  );
}
