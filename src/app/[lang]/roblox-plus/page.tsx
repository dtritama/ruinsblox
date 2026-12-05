import type { Metadata } from "next";
import { Suspense } from "react";

import { RobloxPlusPanel } from "@/components/roblox-plus/roblox-plus-panel";
import { CloudBank } from "@/components/ui/cloud-bank";
import { getI18n } from "@/i18n/get-dictionary";
import { localeAlternates } from "@/i18n/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  return {
    title: dict.robloxPlus.metaTitle,
    description: dict.robloxPlus.metaDescription,
    alternates: localeAlternates(locale, "/roblox-plus"),
  };
}

export default function RobloxPlusPage() {
  return (
    <div className="relative isolate overflow-clip pt-24 pb-14 lg:pt-32 lg:pb-20">
      {/* Same soft pink clouds as the Robux page (decoration). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem]">
        <div className="absolute inset-0 bg-grid mask-[radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <CloudBank
          tone="pink"
          className="top-[4%] -left-[13rem] w-[22rem] sm:-left-[12rem] sm:w-[28rem] lg:-left-[10rem] lg:w-[30rem]"
        />
        <CloudBank
          tone="pink"
          flip
          className="top-[10%] -right-[13rem] w-[22rem] [animation-delay:-9s] sm:-right-[12rem] sm:w-[28rem] lg:-right-[10rem] lg:w-[30rem]"
        />
      </div>
      {/* The panel reads ?option= (package picked on the home page), which needs a Suspense boundary. */}
      <Suspense fallback={<div className="mx-auto h-[40rem] max-w-7xl animate-pulse rounded-[2rem] bg-brand-50" />}>
        <RobloxPlusPanel />
      </Suspense>
    </div>
  );
}
