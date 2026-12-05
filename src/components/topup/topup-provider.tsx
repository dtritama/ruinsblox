"use client";

import { AnimatePresence } from "motion/react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";

import { useStoreSettings } from "@/components/providers/settings-provider";
import { localeHref } from "@/i18n/config";
import { useI18n } from "@/i18n/i18n-provider";
import { findCheckoutProduct } from "@/lib/catalog";
import type { Product } from "@/types";

// The checkout dialog is only needed after a click, so it's split into its own chunk.
const TopUpDialog = dynamic(() => import("./topup-dialog").then((mod) => mod.TopUpDialog), { ssr: false });

interface TopUpContextValue {
  /** Open checkout for a product, optionally with an option pre-selected. */
  openTopUp: (slug: string, optionId?: string) => void;
}

const TopUpContext = createContext<TopUpContextValue | null>(null);

interface ActiveOrder {
  product: Product;
  optionId?: string;
}

export function TopUpProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActiveOrder | null>(null);
  const { products } = useStoreSettings();
  const { locale } = useI18n();
  const router = useRouter();

  const openTopUp = useCallback(
    (slug: string, optionId?: string) => {
      const product = findCheckoutProduct(products, slug);
      if (!product) return;
      // Roblox Plus has its own page (/roblox-plus) with the checkout on it.
      if (product.category === "premium" && products.find((item) => item.category === "premium") === product) {
        const query = optionId ? `?option=${encodeURIComponent(optionId)}` : "";
        router.push(`${localeHref(locale, "/roblox-plus")}${query}`);
        return;
      }
      setActive({ product, optionId });
    },
    [products, locale, router],
  );

  const close = useCallback(() => setActive(null), []);
  const value = useMemo(() => ({ openTopUp }), [openTopUp]);

  return (
    <TopUpContext value={value}>
      {children}
      <AnimatePresence>
        {active ? (
          <TopUpDialog
            key={`${active.product.slug}:${active.optionId ?? ""}`}
            product={active.product}
            initialOptionId={active.optionId}
            onClose={close}
          />
        ) : null}
      </AnimatePresence>
    </TopUpContext>
  );
}

export function useTopUp() {
  const context = use(TopUpContext);
  if (!context) throw new Error("useTopUp must be used inside <TopUpProvider>");
  return context;
}
