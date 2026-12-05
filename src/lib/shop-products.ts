import type { LocalizedText } from "@/i18n/config";
import type { DeliveryType, Product, ProductCategory, ProductIcon, ProductOption, ProductTag } from "@/types";

/**
 * Shop products the owner edits in /admin/products (stored as one list in the `settings` table,
 * key `catalog.products`; nothing stored = the starter list in src/data/products.ts).
 * Pure rules shared by the admin form and the server: limits, choices and validation.
 */

export const CATALOG_KEY = "catalog.products";

export const PRODUCT_LIMITS = {
  maxProducts: 60,
  maxOptions: 40,
  nameMin: 2,
  nameMax: 40,
  subtitleMax: 80,
  labelMax: 60,
  priceMin: 1000,
  priceMax: 50_000_000,
} as const;

export const PRODUCT_CATEGORIES = ["items", "premium", "giftcard"] as const satisfies readonly ProductCategory[];
export type ShopProductCategory = (typeof PRODUCT_CATEGORIES)[number];

/** Delivery a shop product can have ("gift" is for gamepasses only). */
export const PRODUCT_DELIVERIES = ["trade", "voucher", "login"] as const satisfies readonly DeliveryType[];

export const PRODUCT_ICONS = [
  "apple",
  "sprout",
  "egg",
  "gem",
  "sword",
  "house",
  "target",
  "sparkles",
  "crown",
  "gift",
  "coins",
  "robloxPlus",
] as const satisfies readonly ProductIcon[];

export const PRODUCT_TAGS = ["Hot", "New", "Promo", "Best value"] as const satisfies readonly ProductTag[];

/** Cover colours to pick from (soft pink → deeper pink, like the rest of the store). */
export const PRODUCT_ACCENTS = [
  ["#ffcadb", "#ea4f86"],
  ["#ffc8da", "#f774a0"],
  ["#fbc196", "#ea4f86"],
  ["#ffa3c1", "#d9416f"],
  ["#fedcbf", "#ea4f86"],
  ["#ffefe0", "#f774a0"],
  ["#e9d5ff", "#c0508f"],
  ["#c7e9ff", "#e0659a"],
] as const satisfies readonly (readonly [string, string])[];

/** Uploaded cover images: `/products/<uuid>.<ext>` (see app/products/[file]). */
export const PRODUCT_IMAGE = /^\/products\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
const OPTION_ID = /^[a-z0-9-]{1,80}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type ProductError = "name" | "subtitle" | "category" | "delivery" | "icon" | "accent" | "tag" | "options";
/** Per option row: which of its fields are wrong. */
export type OptionError = "label" | "price" | "originalPrice";

export interface ProductOptionInput {
  /** An existing option's id (kept so open checkouts and flash deals still match); empty for a new one. */
  id: string;
  labelId: string;
  labelEn: string;
  price: string | number;
  originalPrice: string | number;
}

export interface ProductInput {
  name: string;
  subtitleId: string;
  subtitleEn: string;
  category: string;
  delivery: string;
  icon: string;
  accent: number | string;
  tag: string;
  options: ProductOptionInput[];
}

/** The product fields the form edits (slug, image and visibility are handled apart). */
export type ParsedProduct = Pick<Product, "name" | "subtitle" | "category" | "delivery" | "icon" | "accent" | "tag"> & {
  options: (Omit<ProductOption, "id"> & { id: string | null })[];
};

export type ParseProductResult =
  | { ok: true; value: ParsedProduct }
  | { ok: false; errors: Partial<Record<ProductError, true>>; optionErrors: Partial<Record<OptionError, true>>[] };

const text = (value: unknown, max: number) =>
  typeof value === "string"
    ? value
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max + 1)
    : "";

/** "Rp 25.000", "25000", 25000 → 25000; anything else → NaN. */
export function parseRupiah(value: unknown): number {
  if (typeof value === "number") return Number.isSafeInteger(value) ? value : Number.NaN;
  if (typeof value !== "string") return Number.NaN;
  const digits = value.replace(/[^\d]/g, "");
  return digits && digits.length <= 10 ? Number(digits) : Number.NaN;
}

const validPrice = (price: number) =>
  Number.isSafeInteger(price) && price >= PRODUCT_LIMITS.priceMin && price <= PRODUCT_LIMITS.priceMax;

export function parseProduct(input: ProductInput): ParseProductResult {
  const errors: Partial<Record<ProductError, true>> = {};
  const name = text(input.name, PRODUCT_LIMITS.nameMax);
  if (name.length < PRODUCT_LIMITS.nameMin || name.length > PRODUCT_LIMITS.nameMax) errors.name = true;
  const subtitleId = text(input.subtitleId, PRODUCT_LIMITS.subtitleMax);
  const subtitleEn = text(input.subtitleEn, PRODUCT_LIMITS.subtitleMax);
  if (subtitleId.length > PRODUCT_LIMITS.subtitleMax || subtitleEn.length > PRODUCT_LIMITS.subtitleMax) {
    errors.subtitle = true;
  }
  const category = PRODUCT_CATEGORIES.find((item) => item === input.category);
  if (!category) errors.category = true;
  const delivery = PRODUCT_DELIVERIES.find((item) => item === input.delivery);
  if (!delivery) errors.delivery = true;
  const icon = PRODUCT_ICONS.find((item) => item === input.icon);
  if (!icon) errors.icon = true;
  const accentIndex = Number(input.accent);
  const accent = Number.isInteger(accentIndex) ? PRODUCT_ACCENTS[accentIndex] : undefined;
  if (!accent) errors.accent = true;
  const tag = input.tag === "" ? undefined : PRODUCT_TAGS.find((item) => item === input.tag);
  if (input.tag !== "" && !tag) errors.tag = true;

  const rows = Array.isArray(input.options) ? input.options.slice(0, PRODUCT_LIMITS.maxOptions + 1) : [];
  if (rows.length === 0 || rows.length > PRODUCT_LIMITS.maxOptions) errors.options = true;
  const optionErrors: Partial<Record<OptionError, true>>[] = [];
  const options: ParsedProduct["options"] = [];
  for (const row of rows) {
    const rowErrors: Partial<Record<OptionError, true>> = {};
    const labelId = text(row?.labelId, PRODUCT_LIMITS.labelMax);
    const labelEn = text(row?.labelEn, PRODUCT_LIMITS.labelMax);
    if (!labelId || labelId.length > PRODUCT_LIMITS.labelMax || labelEn.length > PRODUCT_LIMITS.labelMax) {
      rowErrors.label = true;
    }
    const price = parseRupiah(row?.price);
    if (!validPrice(price)) rowErrors.price = true;
    const hasOriginal = row?.originalPrice !== "" && row?.originalPrice !== undefined && row?.originalPrice !== null;
    const originalPrice = hasOriginal ? parseRupiah(row.originalPrice) : undefined;
    if (originalPrice !== undefined && (!validPrice(originalPrice) || originalPrice <= price)) {
      rowErrors.originalPrice = true;
    }
    optionErrors.push(rowErrors);
    options.push({
      id: typeof row?.id === "string" && OPTION_ID.test(row.id) ? row.id : null,
      label: { id: labelId, en: labelEn || labelId },
      amount: 1,
      price,
      ...(originalPrice !== undefined ? { originalPrice } : {}),
    });
  }

  if (Object.keys(errors).length > 0 || optionErrors.some((row) => Object.keys(row).length > 0)) {
    return { ok: false, errors, optionErrors };
  }
  const subtitle: LocalizedText = { id: subtitleId, en: subtitleEn || subtitleId };
  return {
    ok: true,
    value: {
      name,
      subtitle,
      category: category!,
      delivery: delivery!,
      icon: icon!,
      accent: accent!,
      ...(tag ? { tag } : {}),
      options,
    },
  };
}

/** "Blox Fruits!" → "blox-fruits". Never empty. */
export function slugify(name: string) {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug || "produk";
}

/** Index of the product's cover colours in PRODUCT_ACCENTS (unknown → 0). */
export function accentIndex(accent: readonly [string, string]) {
  const index = PRODUCT_ACCENTS.findIndex(([from, to]) => from === accent[0] && to === accent[1]);
  return Math.max(0, index);
}

const isText = (value: unknown): value is LocalizedText =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as LocalizedText).id === "string" &&
  typeof (value as LocalizedText).en === "string";

/**
 * A stored catalogue read back from the database. Anything malformed is dropped (never breaks the
 * shop); null when nothing usable is stored, so the starter list is used.
 */
export function parseStoredCatalog(value: unknown): Product[] | null {
  if (!Array.isArray(value)) return null;
  const products: Product[] = [];
  const slugs = new Set<string>();
  for (const raw of value.slice(0, PRODUCT_LIMITS.maxProducts)) {
    const item = raw as Partial<Product> | null;
    if (!item || typeof item.slug !== "string" || !SLUG.test(item.slug) || slugs.has(item.slug)) continue;
    if (typeof item.name !== "string" || !item.name || !isText(item.subtitle)) continue;
    if (!PRODUCT_CATEGORIES.includes(item.category as ShopProductCategory)) continue;
    if (!PRODUCT_DELIVERIES.includes(item.delivery as (typeof PRODUCT_DELIVERIES)[number])) continue;
    if (!PRODUCT_ICONS.includes(item.icon as (typeof PRODUCT_ICONS)[number])) continue;
    if (!Array.isArray(item.accent) || item.accent.length !== 2) continue;
    const options = (Array.isArray(item.options) ? item.options : []).filter(
      (option): option is ProductOption =>
        typeof option?.id === "string" &&
        OPTION_ID.test(option.id) &&
        isText(option.label) &&
        validPrice(option.price) &&
        (option.originalPrice === undefined ||
          (validPrice(option.originalPrice) && option.originalPrice > option.price)),
    );
    if (options.length === 0) continue;
    slugs.add(item.slug);
    products.push({
      slug: item.slug,
      name: item.name,
      subtitle: item.subtitle,
      category: item.category!,
      icon: item.icon!,
      accent: [String(item.accent[0]), String(item.accent[1])],
      ...(item.tag && PRODUCT_TAGS.includes(item.tag) ? { tag: item.tag } : {}),
      delivery: item.delivery!,
      options: options.map((option) => ({
        id: option.id,
        label: option.label,
        amount: Number.isSafeInteger(option.amount) && option.amount > 0 ? option.amount : 1,
        price: option.price,
        ...(option.originalPrice ? { originalPrice: option.originalPrice } : {}),
      })),
      ...(typeof item.image === "string" && PRODUCT_IMAGE.test(item.image) ? { image: item.image } : {}),
      ...(item.hidden === true ? { hidden: true } : {}),
    });
  }
  return products;
}
