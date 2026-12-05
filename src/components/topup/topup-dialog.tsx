"use client";

import { m } from "motion/react";
import { X } from "lucide-react";
import { useId, useRef } from "react";

import { ProductArt } from "@/components/ui/product-art";
import { useDialogA11y } from "@/hooks/use-dialog-a11y";
import { useI18n } from "@/i18n/i18n-provider";
import type { Product } from "@/types";

import { ProductCheckout } from "./product-checkout";

interface TopUpDialogProps {
  product: Product;
  initialOptionId?: string;
  onClose: () => void;
}

export function TopUpDialog({ product, initialOptionId, onClose }: TopUpDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogA11y(panelRef, onClose);

  const { locale, dict } = useI18n();

  return (
    <div className="fixed inset-0 z-70 flex items-end justify-center sm:items-center sm:p-6">
      <m.div
        aria-hidden="true"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        className="absolute inset-0 bg-coal/50 backdrop-blur-sm"
      />

      <m.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ opacity: 0, y: 60, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:max-w-4xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="relative flex items-center gap-4 border-b border-brand-100 bg-linear-to-r from-brand-50 to-white p-4 sm:p-5">
          <ProductArt
            icon={product.icon}
            accent={product.accent}
            image={product.image}
            className="grid size-14 shrink-0 place-items-center rounded-2xl"
            iconClassName="relative size-7 text-snow"
          />
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="truncate text-lg font-bold text-ink-900 sm:text-xl">
              {product.name}
            </h2>
            <p className="truncate text-sm text-ink-500">{product.subtitle[locale]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="grid size-10 place-items-center rounded-xl text-ink-500 transition-colors hover:bg-brand-50 hover:text-ink-900"
          >
            <X className="size-5" />
          </button>
        </div>

        <ProductCheckout product={product} initialOptionId={initialOptionId} onDone={onClose} />
      </m.div>
    </div>
  );
}
