import "server-only";
import { eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { products as starterProducts } from "@/data/products";
import { findCheckoutProduct } from "@/lib/catalog";
import { CATALOG_KEY, parseStoredCatalog } from "@/lib/shop-products";
import { getDb, schema } from "@/server/db";
import type { Product } from "@/types";

/**
 * Shop products (premium, gift cards, game items) as the owner edits them in /admin/products.
 * Stored as one list in `settings` (key `catalog.products`); nothing stored yet = the starter list in
 * src/data/products.ts. Orders copy the name, item and price, so edits never change existing orders.
 * - getShopCatalog(): cached, for pages (tag `catalog`, refreshed right after a save).
 * - getFreshShopCatalog(): straight from the database, for pricing and creating orders.
 * A database problem never breaks the shop: the starter list is used instead.
 */

export const CATALOG_TAG = "catalog";

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function read(db: ReturnType<typeof getDb> | Tx = getDb()): Promise<Product[]> {
  const [row] = await db
    .select({ value: schema.settings.value })
    .from(schema.settings)
    .where(eq(schema.settings.key, CATALOG_KEY))
    .limit(1);
  return (row ? parseStoredCatalog(row.value) : null) ?? [...starterProducts];
}

/** Every shop product, hidden ones included (pages filter them; the admin shows them). */
export async function getShopCatalog(): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  try {
    return await read();
  } catch (error) {
    console.warn("[catalog] using the starter products:", error instanceof Error ? error.message : error);
    return [...starterProducts];
  }
}

export async function getFreshShopCatalog(): Promise<Product[]> {
  try {
    return await read();
  } catch (error) {
    console.error("[catalog] read failed, using the starter products", error);
    return [...starterProducts];
  }
}

/** A product as it can be bought right now (fresh; hidden or deleted → undefined). */
export async function getCheckoutProduct(slug: string) {
  return findCheckoutProduct(await getFreshShopCatalog(), slug);
}

/**
 * Changes the list inside one transaction, one admin at a time (advisory lock), so two saves never
 * overwrite each other. `change` gets the current list and returns the new one, or an error code.
 */
export async function updateShopCatalog<E extends string>(
  adminId: string,
  change: (current: Product[]) => Product[] | { error: E },
): Promise<{ ok: true } | { error: E }> {
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${CATALOG_KEY}))`);
    const next = change(await read(tx));
    if (!Array.isArray(next)) return next;
    await tx
      .insert(schema.settings)
      .values({ key: CATALOG_KEY, value: next, updatedBy: adminId })
      .onConflictDoUpdate({
        target: schema.settings.key,
        set: { value: next, updatedBy: adminId, updatedAt: new Date() },
      });
    return { ok: true as const };
  });
}
