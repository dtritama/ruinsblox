"use client";

import { Crown } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { useStoreSettings } from "@/components/providers/settings-provider";
import { ProductCheckout } from "@/components/topup/product-checkout";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ProductArt } from "@/components/ui/product-art";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { localeHref } from "@/i18n/config";
import { useI18n } from "@/i18n/i18n-provider";

/**
 * /roblox-plus: the Roblox Plus product (the first shop product in the "Roblox Plus" category, as the
 * owner set it up in /admin/products) with its checkout right on the page, like the Robux panel.
 * `?option=<id>` pre-selects a package (shop card / flash deal).
 */
export function RobloxPlusPanel() {
  const { locale, dict } = useI18n();
  const t = dict.robloxPlus;
  const { products } = useStoreSettings();
  const product = products.find((item) => item.category === "premium");
  const option = useSearchParams().get("option") ?? undefined;
  const initialOptionId = product?.options.some((item) => item.id === option) ? option : undefined;

  return (
    <section id="roblox-plus-panel" aria-labelledby="roblox-plus-title" className="relative scroll-mt-20">
      <Container>
        <SectionHeading
          as="h1"
          id="roblox-plus-title"
          eyebrow={t.eyebrow}
          title={
            <>
              {t.titleStart} <span className="text-highlight">{t.titleHighlight}</span>
            </>
          }
          description={t.description}
        />

        <Reveal className="mt-10 overflow-clip rounded-[2rem] border border-brand-100 bg-white shadow-xl shadow-brand-900/5">
          {product ? (
            <>
              <div className="flex items-center gap-4 border-b border-brand-100 bg-linear-to-r from-brand-50 to-white p-5 sm:px-8">
                <ProductArt
                  icon={product.icon}
                  accent={product.accent}
                  image={product.image}
                  className="grid size-14 shrink-0 place-items-center rounded-2xl"
                  iconClassName="relative size-7 text-snow"
                />
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-ink-900 sm:text-xl">{product.name}</h2>
                  <p className="text-sm text-ink-500">{product.subtitle[locale]}</p>
                </div>
              </div>
              <ProductCheckout
                key={`${product.slug}:${initialOptionId ?? ""}`}
                product={product}
                initialOptionId={initialOptionId}
                layout="page"
                onDone={() => undefined}
                doneLabel={t.newOrder}
              />
            </>
          ) : (
            <div className="grid place-items-center gap-4 px-6 py-16 text-center">
              <Crown className="size-10 text-brand-400" aria-hidden="true" />
              <p className="max-w-sm text-ink-700">{t.unavailable}</p>
              <Link href={localeHref(locale, "#shop")} className={buttonVariants({ variant: "soft" })}>
                {t.toShop}
              </Link>
            </div>
          )}
        </Reveal>
      </Container>
    </section>
  );
}
