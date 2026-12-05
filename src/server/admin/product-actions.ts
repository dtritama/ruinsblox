"use server";

import { updateTag } from "next/cache";
import { PRODUCT_IMAGE, PRODUCT_LIMITS, parseProduct, slugify, type ProductInput } from "@/lib/shop-products";
import type { OptionError, ProductError } from "@/lib/shop-products";
import { requireAdmin } from "@/server/auth/admin";
import { CATALOG_TAG, updateShopCatalog } from "@/server/catalog";
import { deleteProductImage, saveProductImage } from "@/server/payments/proof-storage";
import { SETTINGS_TAG } from "@/server/settings";
import type { Product } from "@/types";

/**
 * /admin/products actions. Owner only: these decide what is sold and for how much. Every input is
 * untrusted: the product is re-validated here (lib/shop-products.ts), prices are whole Rupiah.
 */

export interface ProductState {
  ok?: boolean;
  error?: "forbidden" | "invalid" | "badImage" | "full" | "notFound" | "unavailable";
  fields?: Partial<Record<ProductError, true>>;
  optionFields?: Partial<Record<OptionError, true>>[];
}

type Failure = Exclude<ProductState["error"], undefined>;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isSlug = (value: unknown): value is string => typeof value === "string" && value.length <= 60 && SLUG.test(value);
const randomId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8);
const imageFile = (image?: string) => image?.split("/").pop() ?? "";

async function run(change: (adminId: string) => Promise<ProductState>): Promise<ProductState> {
  const admin = await requireAdmin();
  if (admin.role !== "owner") return { error: "forbidden" };
  try {
    const result = await change(admin.id);
    if (result.ok) {
      updateTag(CATALOG_TAG);
      // The stock switches (settings) only keep slugs that still exist.
      updateTag(SETTINGS_TAG);
    }
    return result;
  } catch (error) {
    console.error("[admin] product change failed", error);
    return { error: "unavailable" };
  }
}

/**
 * Add (no `slug`) or edit a product. FormData: `slug`, `product` (JSON of ProductInput), `hidden`
 * ("1" = hidden), optional `image` file, `removeImage=1` back to the generated cover.
 */
export async function saveProductAction(formData: FormData): Promise<ProductState> {
  return run(async (adminId) => {
    if (!(formData instanceof FormData)) return { error: "invalid" };
    const slug = formData.get("slug");
    if (slug !== null && slug !== "" && !isSlug(slug)) return { error: "notFound" };
    const json = formData.get("product");
    if (typeof json !== "string" || json.length > 30_000) return { error: "invalid" };
    let input: ProductInput;
    try {
      input = JSON.parse(json) as ProductInput;
    } catch {
      return { error: "invalid" };
    }
    if (typeof input !== "object" || input === null) return { error: "invalid" };
    const parsed = parseProduct(input);
    if (!parsed.ok) return { error: "invalid", fields: parsed.errors, optionFields: parsed.optionErrors };

    // A new picture is stored first; removed again if the save fails.
    let newImage: string | null = null;
    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      const saved = await saveProductImage(file);
      if (!saved.ok) return { error: "badImage" };
      newImage = `/products/${saved.file}`;
    }
    const removeImage = formData.get("removeImage") === "1";
    const hidden = formData.get("hidden") === "1";

    let oldImage: string | undefined;
    const result = await updateShopCatalog<Failure>(adminId, (current) => {
      const existing = slug ? current.find((product) => product.slug === slug) : undefined;
      if (slug && !existing) return { error: "notFound" };
      if (!existing && current.length >= PRODUCT_LIMITS.maxProducts) return { error: "full" };

      // A new product gets a slug from its name (kept for good: orders and stock refer to it).
      let productSlug = existing?.slug ?? slugify(parsed.value.name);
      if (!existing) {
        const base = productSlug;
        for (let n = 2; current.some((product) => product.slug === productSlug); n++) productSlug = `${base}-${n}`;
      }
      // Options keep their id when they already belonged to this product; new rows get a fresh one.
      const ownIds = new Set(existing?.options.map((option) => option.id));
      const used = new Set<string>();
      const options = parsed.value.options.map(({ id, ...option }) => {
        let optionId = id && ownIds.has(id) && !used.has(id) ? id : `${productSlug}-${randomId()}`;
        while (used.has(optionId)) optionId = `${productSlug}-${randomId()}`;
        used.add(optionId);
        return { id: optionId, ...option };
      });

      oldImage = existing?.image;
      const image = newImage ?? (removeImage ? undefined : existing?.image);
      const { tag, ...fields } = parsed.value;
      const product: Product = {
        slug: productSlug,
        ...fields,
        ...(tag ? { tag } : {}),
        options,
        ...(image ? { image } : {}),
        ...(hidden ? { hidden: true } : {}),
      };
      return existing ? current.map((item) => (item.slug === existing.slug ? product : item)) : [...current, product];
    });

    if ("error" in result) {
      if (newImage) await deleteProductImage(imageFile(newImage)).catch(() => undefined);
      return { error: result.error };
    }
    // The old picture is no longer used anywhere (orders keep no pictures).
    if (oldImage && PRODUCT_IMAGE.test(oldImage) && (newImage || removeImage)) {
      await deleteProductImage(imageFile(oldImage)).catch(() => undefined);
    }
    return { ok: true };
  });
}

export async function setProductHiddenAction(slug: string, hidden: boolean): Promise<ProductState> {
  return run(async (adminId) => {
    if (!isSlug(slug) || typeof hidden !== "boolean") return { error: "invalid" };
    return updateShopCatalog<Failure>(adminId, (current) => {
      if (!current.some((product) => product.slug === slug)) return { error: "notFound" };
      return current.map((product) => {
        if (product.slug !== slug) return product;
        const next: Product = { ...product };
        if (hidden) next.hidden = true;
        else delete next.hidden;
        return next;
      });
    });
  });
}

export async function moveProductAction(slug: string, direction: "up" | "down"): Promise<ProductState> {
  return run(async (adminId) => {
    if (!isSlug(slug) || (direction !== "up" && direction !== "down")) return { error: "invalid" };
    return updateShopCatalog<Failure>(adminId, (current) => {
      const from = current.findIndex((product) => product.slug === slug);
      if (from < 0) return { error: "notFound" };
      const to = direction === "up" ? from - 1 : from + 1;
      if (to < 0 || to >= current.length) return current;
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  });
}

/** Orders keep their own copy of the name, item and price, so deleting never touches them. */
export async function deleteProductAction(slug: string): Promise<ProductState> {
  return run(async (adminId) => {
    if (!isSlug(slug)) return { error: "invalid" };
    let image: string | undefined;
    const result = await updateShopCatalog<Failure>(adminId, (current) => {
      const product = current.find((item) => item.slug === slug);
      if (!product) return { error: "notFound" };
      image = product.image;
      return current.filter((item) => item.slug !== slug);
    });
    if ("error" in result) return result;
    if (image && PRODUCT_IMAGE.test(image)) await deleteProductImage(imageFile(image)).catch(() => undefined);
    return { ok: true };
  });
}
