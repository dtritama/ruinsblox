import { Lock } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { adminCopy } from "@/app/admin/copy";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireAdmin } from "@/server/auth/admin";
import { getFreshShopCatalog } from "@/server/catalog";
import { getFreshSettings } from "@/server/settings";

export const metadata: Metadata = { title: adminCopy.products.title };

const t = adminCopy.products;

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-6xl animate-pulse px-4 py-24" aria-busy="true" />}>
      <Products />
    </Suspense>
  );
}

async function Products() {
  const admin = await requireAdmin();
  const [products, { soldOut }] = await Promise.all([getFreshShopCatalog(), getFreshSettings()]);
  const owner = admin.role === "owner";

  return (
    <AdminShell admin={admin} current="products">
      <h1 className="text-2xl font-bold text-ink-900">{t.title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-500">{t.description}</p>
      {!owner ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-blush-50 px-4 py-3 text-sm text-blush-900">
          <Lock className="size-4 shrink-0" aria-hidden="true" />
          {t.ownerOnly}
        </p>
      ) : null}
      <ProductEditor products={products} soldOut={soldOut.products} owner={owner} />
    </AdminShell>
  );
}
