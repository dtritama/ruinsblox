"use client";

import { ArrowDown, ArrowUp, ImageUp, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";

import { adminCopy } from "@/app/admin/copy";
import { SubmitError } from "@/components/checkout/submit-error";
import { Button } from "@/components/ui/button";
import { ProductArt, ProductIcon } from "@/components/ui/product-art";
import { orderConfig } from "@/data/orders";
import { formatIDR, interpolate } from "@/i18n/format";
import { getStartingPrice } from "@/lib/catalog";
import {
  accentIndex,
  parseProduct,
  parseRupiah,
  PRODUCT_ACCENTS,
  PRODUCT_CATEGORIES,
  PRODUCT_DELIVERIES,
  PRODUCT_ICONS,
  PRODUCT_LIMITS,
  PRODUCT_TAGS,
  type OptionError,
  type ProductError,
  type ProductInput,
} from "@/lib/shop-products";
import { cn } from "@/lib/utils";
import {
  deleteProductAction,
  moveProductAction,
  saveProductAction,
  setProductHiddenAction,
  type ProductState,
} from "@/server/admin/product-actions";
import type { Product } from "@/types";

const t = adminCopy.products;
const dialogClass =
  "m-auto w-[calc(100%-2rem)] translate-y-0 rounded-[1.75rem] bg-white p-0 text-ink-900 opacity-100 shadow-2xl transition-[opacity,translate] duration-200 backdrop:bg-coal/50 backdrop:backdrop-blur-sm dark:border dark:border-brand-100 dark:backdrop:bg-black/60 starting:open:translate-y-3 starting:open:opacity-0";
const iconButton =
  "grid size-11 place-items-center rounded-xl text-ink-500 transition-colors enabled:hover:bg-brand-50 enabled:hover:text-ink-900 disabled:opacity-30";
const control =
  "h-12 w-full min-w-0 rounded-xl border-2 bg-white px-4 text-base text-ink-900 outline-none placeholder:text-ink-300 focus:border-brand-500 sm:text-sm";
const controlState = (invalid: boolean) => (invalid ? "border-blush-500" : "border-brand-100 hover:border-brand-300");

const failed = (): ProductState => ({ error: "unavailable" });

/** "25000" → "25.000" while typing a price. */
const rupiah = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 9);
  return digits ? Number(digits).toLocaleString("id-ID") : "";
};

/** /admin/products: the shop products — add, edit, show/hide, order, delete. */
export function ProductEditor({
  products,
  soldOut,
  owner,
}: {
  products: Product[];
  soldOut: string[];
  owner: boolean;
}) {
  const router = useRouter();
  const [busy, startBusy] = useTransition();
  const [error, setError] = useState<ProductState["error"] | null>(null);
  // key: every opening starts with a fresh form.
  const [editing, setEditing] = useState<{ key: number; product: Product | null } | null>(null);
  const [removing, setRemoving] = useState<Product | null>(null);

  const run = (action: () => Promise<ProductState>) =>
    startBusy(async () => {
      const result = await action().catch(failed);
      setError(result.error ?? null);
      router.refresh();
    });
  const edit = (product: Product | null) => setEditing({ key: Date.now(), product });
  const done = () => {
    setEditing(null);
    setRemoving(null);
    setError(null);
    router.refresh();
  };

  return (
    <section aria-labelledby="product-list" className="mt-6 rounded-[1.75rem] border border-brand-100 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2 id="product-list" className="text-lg font-bold text-ink-900">
            {t.list}
          </h2>
          <p className="text-xs text-ink-500">
            {t.stockNote}{" "}
            <Link href="/admin/settings#settings-soldOut" className="font-semibold text-brand-700 underline">
              {t.stockLink}
            </Link>
          </p>
        </div>
        {owner ? (
          <Button onClick={() => edit(null)} disabled={products.length >= PRODUCT_LIMITS.maxProducts}>
            <Plus className="size-4" aria-hidden="true" />
            {t.add}
          </Button>
        ) : null}
      </div>
      <SubmitError message={error ? t.errors[error] : null} className="mx-4 mb-4 sm:mx-5" />

      {products.length === 0 ? (
        <p className="border-t border-brand-100 px-6 py-12 text-center text-sm text-ink-500">{t.empty}</p>
      ) : (
        <ul className="divide-y divide-brand-100 border-t border-brand-100">
          {products.map((product, index) => {
            const shown = !product.hidden;
            return (
              <li key={product.slug} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
                <div className={cn("flex min-w-0 flex-1 basis-64 items-center gap-4", !shown && "opacity-50")}>
                  <ProductArt
                    icon={product.icon}
                    accent={product.accent}
                    image={product.image}
                    className="grid h-14 w-20 shrink-0 place-items-center rounded-xl"
                    iconClassName="relative size-7 text-snow drop-shadow"
                  />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold break-words text-ink-900">
                      {product.name}
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
                        {t.categories[product.category as keyof typeof t.categories] ?? product.category}
                      </span>
                      {soldOut.includes(product.slug) ? (
                        <span className="rounded-full bg-coal px-2 py-0.5 text-[11px] font-bold text-snow">
                          {t.soldOutBadge}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm break-words text-ink-500">{product.subtitle.id}</p>
                    <p className="text-xs text-ink-500 tabular-nums">
                      {interpolate(t.count, {
                        n: product.options.length,
                        price: formatIDR(getStartingPrice(product)),
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={shown}
                    aria-label={interpolate(t.toggle, { name: product.name })}
                    disabled={!owner || busy}
                    onClick={() => run(() => setProductHiddenAction(product.slug, shown))}
                    className="mr-2 flex h-11 items-center gap-2.5 text-sm font-medium text-ink-700"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-6 w-11 rounded-full p-0.5 transition-colors",
                        shown ? "bg-brand-500" : "bg-ink-300",
                      )}
                    >
                      <span
                        className={cn(
                          "size-5 rounded-full bg-snow shadow transition-transform",
                          shown && "translate-x-5",
                        )}
                      />
                    </span>
                    <span className="w-16 text-left">{shown ? t.shown : t.hidden}</span>
                  </button>
                  {owner ? (
                    <div className="flex">
                      <IconButton
                        label={interpolate(t.up, { name: product.name })}
                        disabled={busy || index === 0}
                        onClick={() => run(() => moveProductAction(product.slug, "up"))}
                      >
                        <ArrowUp className="size-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={interpolate(t.down, { name: product.name })}
                        disabled={busy || index === products.length - 1}
                        onClick={() => run(() => moveProductAction(product.slug, "down"))}
                      >
                        <ArrowDown className="size-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={interpolate(t.editOne, { name: product.name })}
                        disabled={busy}
                        onClick={() => edit(product)}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={interpolate(t.removeOne, { name: product.name })}
                        disabled={busy}
                        onClick={() => setRemoving(product)}
                        className="enabled:hover:bg-blush-50 enabled:hover:text-blush-700"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </IconButton>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing ? (
        <ProductDialog key={editing.key} product={editing.product} onClose={() => setEditing(null)} onSaved={done} />
      ) : null}
      {removing ? (
        <RemoveDialog key={removing.slug} product={removing} onClose={() => setRemoving(null)} onRemoved={done} />
      ) : null}
    </section>
  );
}

function IconButton({
  label,
  className,
  ...props
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return <button type="button" aria-label={label} title={label} className={cn(iconButton, className)} {...props} />;
}

/** Opens as soon as it is mounted; unmounted again by onClose. */
function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return ref;
}

interface OptionRow {
  /** Stable React key; also the option id sent back when it already existed. */
  key: string;
  id: string;
  labelId: string;
  labelEn: string;
  price: string;
  originalPrice: string;
}

let rowCounter = 0;
const newRow = (): OptionRow => ({
  key: `new-${++rowCounter}`,
  id: "",
  labelId: "",
  labelEn: "",
  price: "",
  originalPrice: "",
});

function ProductDialog({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const ref = useModal();
  const id = useId();
  const [pending, startSave] = useTransition();
  const [name, setName] = useState(product?.name ?? "");
  const [subtitleId, setSubtitleId] = useState(product?.subtitle.id ?? "");
  const [subtitleEn, setSubtitleEn] = useState(
    product && product.subtitle.en !== product.subtitle.id ? product.subtitle.en : "",
  );
  const [category, setCategory] = useState<string>(product?.category ?? "items");
  const [delivery, setDelivery] = useState<string>(product?.delivery ?? "trade");
  const [tag, setTag] = useState<string>(product?.tag ?? "");
  const [icon, setIcon] = useState<string>(product?.icon ?? "sparkles");
  const [accent, setAccent] = useState(product ? accentIndex(product.accent) : 0);
  const [hidden, setHidden] = useState(product?.hidden ?? false);
  const [rows, setRows] = useState<OptionRow[]>(() =>
    product
      ? product.options.map((option) => ({
          key: option.id,
          id: option.id,
          labelId: option.label.id,
          labelEn: option.label.en !== option.label.id ? option.label.en : "",
          price: rupiah(String(option.price)),
          originalPrice: option.originalPrice ? rupiah(String(option.originalPrice)) : "",
        }))
      : [newRow()],
  );
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<ProductState["error"] | null>(null);
  const [serverFields, setServerFields] = useState<Pick<ProductState, "fields" | "optionFields">>({});

  useEffect(() => () => void (image && URL.revokeObjectURL(image.url)), [image]);

  const input: ProductInput = {
    name,
    subtitleId,
    subtitleEn,
    category,
    delivery,
    icon,
    accent,
    tag,
    options: rows.map(({ id: optionId, labelId, labelEn, price, originalPrice }) => ({
      id: optionId,
      labelId,
      labelEn,
      price,
      originalPrice,
    })),
  };
  const parsed = parseProduct(input);
  const errors: Partial<Record<ProductError, true>> =
    touched && !parsed.ok ? parsed.errors : (serverFields.fields ?? {});
  const optionErrors: Partial<Record<OptionError, true>>[] =
    touched && !parsed.ok ? parsed.optionErrors : (serverFields.optionFields ?? []);
  const keepsImage = Boolean(product?.image) && !removeImage;
  const shownImage = image?.url ?? (keepsImage ? product?.image : undefined);
  const accentColors = PRODUCT_ACCENTS[accent] ?? PRODUCT_ACCENTS[0];

  const updateRow = (key: string, change: Partial<OptionRow>) =>
    setRows((list) => list.map((row) => (row.key === key ? { ...row, ...change } : row)));
  const moveRow = (index: number, by: -1 | 1) =>
    setRows((list) => {
      const next = [...list];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  const pickImage = (file: File | null) => {
    if (!file) return;
    const ok =
      file.size <= orderConfig.proofMaxBytes && (orderConfig.proofTypes as readonly string[]).includes(file.type);
    setError(ok ? null : "badImage");
    if (ok) setImage({ file, url: URL.createObjectURL(file) });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (!parsed.ok) {
      const firstRow = parsed.optionErrors.findIndex((row) => Object.keys(row).length > 0);
      const target = parsed.errors.name
        ? `${id}-name`
        : parsed.errors.subtitle
          ? `${id}-subtitle`
          : firstRow >= 0
            ? `${id}-option-${firstRow}-${Object.keys(parsed.optionErrors[firstRow])[0]}`
            : null;
      if (target) document.getElementById(target)?.focus();
      return;
    }
    const data = new FormData();
    if (product) data.set("slug", product.slug);
    data.set("product", JSON.stringify(input));
    data.set("hidden", hidden ? "1" : "0");
    if (removeImage) data.set("removeImage", "1");
    if (image) data.set("image", image.file);
    startSave(async () => {
      const result = await saveProductAction(data).catch(failed);
      if (result.ok) onSaved();
      else {
        setError(result.error ?? "unavailable");
        setTouched(false);
        setServerFields({ fields: result.fields, optionFields: result.optionFields });
      }
    });
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onCancel={(event) => pending && event.preventDefault()}
      className={cn(dialogClass, "max-h-[calc(100dvh-2rem)] max-w-3xl")}
    >
      <form onSubmit={submit} noValidate className="p-5 sm:p-6">
        <h2 id={`${id}-title`} className="text-xl font-bold">
          {product ? t.editTitle : t.addTitle}
        </h2>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          <Field id={`${id}-name`} label={t.name} error={errors.name ? t.fieldErrors.name : undefined}>
            <input
              id={`${id}-name`}
              value={name}
              maxLength={PRODUCT_LIMITS.nameMax}
              placeholder={t.namePlaceholder}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${id}-name-error` : undefined}
              onChange={(event) => setName(event.target.value)}
              className={cn(control, controlState(Boolean(errors.name)))}
            />
          </Field>
          <Field id={`${id}-tag`} label={t.tag}>
            <select
              id={`${id}-tag`}
              value={tag}
              onChange={(event) => setTag(event.target.value)}
              className={cn(control, controlState(false), "appearance-auto")}
            >
              <option value="">{t.tags.none}</option>
              {PRODUCT_TAGS.map((item) => (
                <option key={item} value={item}>
                  {t.tags[item]}
                </option>
              ))}
            </select>
          </Field>
          <Field id={`${id}-subtitle`} label={t.subtitle} error={errors.subtitle ? t.fieldErrors.subtitle : undefined}>
            <input
              id={`${id}-subtitle`}
              value={subtitleId}
              maxLength={PRODUCT_LIMITS.subtitleMax}
              placeholder={t.subtitlePlaceholder}
              aria-invalid={Boolean(errors.subtitle)}
              onChange={(event) => setSubtitleId(event.target.value)}
              className={cn(control, controlState(Boolean(errors.subtitle)))}
            />
          </Field>
          <Field id={`${id}-subtitle-en`} label={t.subtitleEn} hint={t.subtitleEnHint}>
            <input
              id={`${id}-subtitle-en`}
              value={subtitleEn}
              maxLength={PRODUCT_LIMITS.subtitleMax}
              aria-describedby={`${id}-subtitle-en-hint`}
              onChange={(event) => setSubtitleEn(event.target.value)}
              className={cn(control, controlState(false))}
            />
          </Field>
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
          <ChoiceGroup legend={t.category}>
            <div className="grid grid-cols-3 gap-2">
              {PRODUCT_CATEGORIES.map((item) => (
                <Choice
                  key={item}
                  name={`${id}-category`}
                  checked={category === item}
                  onChange={() => setCategory(item)}
                >
                  {t.categories[item]}
                </Choice>
              ))}
            </div>
          </ChoiceGroup>
          <ChoiceGroup legend={t.delivery}>
            <div className="grid gap-2">
              {PRODUCT_DELIVERIES.map((item) => (
                <Choice
                  key={item}
                  name={`${id}-delivery`}
                  checked={delivery === item}
                  onChange={() => setDelivery(item)}
                  className="h-auto min-h-12 justify-start px-3 py-2 text-left"
                >
                  {t.deliveries[item]}
                </Choice>
              ))}
            </div>
          </ChoiceGroup>
        </div>

        {/* Look of the card: picture or icon + colour, with a live preview. */}
        <fieldset className="mt-6 min-w-0">
          <legend className="text-sm font-semibold">{t.look}</legend>
          <div className="mt-2 grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <div>
              <ProductArt
                icon={icon as Product["icon"]}
                accent={accentColors}
                image={shownImage}
                className="grid aspect-[2/1] w-full place-items-center rounded-2xl"
                iconClassName="relative size-10 text-snow drop-shadow-md"
              />
              <p className="mt-1 text-center text-xs text-ink-500">{t.preview}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-ink-500">{t.icon}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {PRODUCT_ICONS.map((item) => (
                  <label
                    key={item}
                    title={t.iconNames[item]}
                    className={cn(
                      "grid size-11 cursor-pointer place-items-center rounded-xl border-2 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-400",
                      icon === item ? "border-brand-500 bg-brand-50" : "border-brand-100 hover:border-brand-300",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}-icon`}
                      className="sr-only"
                      checked={icon === item}
                      onChange={() => setIcon(item)}
                      aria-label={t.iconNames[item]}
                    />
                    <ProductIcon name={item} className="size-5 text-ink-700" />
                  </label>
                ))}
              </div>
              <p className="mt-3 text-xs text-ink-500">{t.accent}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {PRODUCT_ACCENTS.map(([from, to], index) => (
                  <label
                    key={index}
                    className={cn(
                      "grid size-11 cursor-pointer place-items-center rounded-xl border-2 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-400",
                      accent === index ? "border-ink-900" : "border-transparent hover:border-brand-300",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}-accent`}
                      className="sr-only"
                      checked={accent === index}
                      onChange={() => setAccent(index)}
                      aria-label={interpolate(t.accentOne, { n: index + 1 })}
                    />
                    <span
                      aria-hidden="true"
                      className="size-8 rounded-lg"
                      style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
                    />
                  </label>
                ))}
              </div>
              <p className="mt-3 text-xs text-ink-500">{t.image}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="relative inline-flex">
                  <input
                    id={`${id}-image`}
                    type="file"
                    accept={orderConfig.proofTypes.join(",")}
                    onChange={(event) => {
                      pickImage(event.target.files?.[0] ?? null);
                      event.target.value = "";
                    }}
                    className="peer sr-only"
                  />
                  <label
                    htmlFor={`${id}-image`}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-100 px-4 text-sm font-semibold text-brand-800 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400 hover:bg-brand-200"
                  >
                    <ImageUp className="size-4" aria-hidden="true" />
                    {t.imageChoose}
                  </label>
                </span>
                {image || keepsImage ? (
                  <button
                    type="button"
                    onClick={() => (image ? setImage(null) : setRemoveImage(true))}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                  >
                    <X className="size-4" aria-hidden="true" />
                    {t.imageRemove}
                  </button>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-ink-500">{t.imageHint}</p>
            </div>
          </div>
        </fieldset>

        {/* Items and prices */}
        <fieldset className="mt-6 min-w-0">
          <legend className="text-sm font-semibold">{t.options}</legend>
          <p className="text-xs text-ink-500">{t.optionsHint}</p>
          {errors.options ? <FieldError>{t.fieldErrors.options}</FieldError> : null}
          <ol className="mt-3 grid gap-3">
            {rows.map((row, index) => {
              const rowErrors = optionErrors[index] ?? {};
              const n = index + 1;
              const fieldId = (field: string) => `${id}-option-${index}-${field}`;
              return (
                <li key={row.key} className="rounded-2xl border border-brand-100 p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-700">{interpolate(t.optionNumber, { n })}</span>
                    <div className="-my-2 -mr-2 flex">
                      <IconButton
                        label={interpolate(t.moveOptionUp, { n })}
                        disabled={index === 0}
                        onClick={() => moveRow(index, -1)}
                      >
                        <ArrowUp className="size-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={interpolate(t.moveOptionDown, { n })}
                        disabled={index === rows.length - 1}
                        onClick={() => moveRow(index, 1)}
                      >
                        <ArrowDown className="size-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={interpolate(t.removeOption, { n })}
                        disabled={rows.length === 1}
                        onClick={() => setRows((list) => list.filter((item) => item.key !== row.key))}
                        className="enabled:hover:bg-blush-50 enabled:hover:text-blush-700"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
                    <Field
                      id={fieldId("label")}
                      label={t.optionLabel}
                      error={rowErrors.label ? t.fieldErrors.label : undefined}
                    >
                      <input
                        id={fieldId("label")}
                        value={row.labelId}
                        maxLength={PRODUCT_LIMITS.labelMax}
                        placeholder={t.optionLabelPlaceholder}
                        aria-invalid={Boolean(rowErrors.label)}
                        aria-describedby={rowErrors.label ? `${fieldId("label")}-error` : undefined}
                        onChange={(event) => updateRow(row.key, { labelId: event.target.value })}
                        className={cn(control, controlState(Boolean(rowErrors.label)))}
                      />
                    </Field>
                    <Field id={fieldId("labelEn")} label={t.optionLabelEn}>
                      <input
                        id={fieldId("labelEn")}
                        value={row.labelEn}
                        maxLength={PRODUCT_LIMITS.labelMax}
                        placeholder={t.optionLabelEnPlaceholder}
                        onChange={(event) => updateRow(row.key, { labelEn: event.target.value })}
                        className={cn(control, controlState(false))}
                      />
                    </Field>
                    <Field
                      id={fieldId("price")}
                      label={t.price}
                      error={rowErrors.price ? t.fieldErrors.price : undefined}
                    >
                      <PriceInput
                        id={fieldId("price")}
                        value={row.price}
                        invalid={Boolean(rowErrors.price)}
                        onChange={(price) => updateRow(row.key, { price })}
                      />
                    </Field>
                    <Field
                      id={fieldId("originalPrice")}
                      label={t.originalPrice}
                      error={rowErrors.originalPrice ? t.fieldErrors.originalPrice : undefined}
                    >
                      <PriceInput
                        id={fieldId("originalPrice")}
                        value={row.originalPrice}
                        placeholder={t.originalPricePlaceholder}
                        invalid={Boolean(rowErrors.originalPrice)}
                        onChange={(originalPrice) => updateRow(row.key, { originalPrice })}
                      />
                    </Field>
                  </div>
                </li>
              );
            })}
          </ol>
          <Button
            variant="outline"
            className="mt-3"
            disabled={rows.length >= PRODUCT_LIMITS.maxOptions}
            onClick={() => setRows((list) => [...list, newRow()])}
          >
            <Plus className="size-4" aria-hidden="true" />
            {t.addOption}
          </Button>
        </fieldset>

        <label className="mt-6 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={!hidden}
            onChange={(event) => setHidden(!event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-brand-500"
          />
          <span>
            <span className="font-semibold">{t.showInShop}</span>
            <span className="block text-xs text-ink-500">{t.showInShopHint}</span>
          </span>
        </label>

        <SubmitError message={error ? t.errors[error] : null} className="mt-4" />

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" disabled={pending} onClick={() => ref.current?.close()}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {pending ? t.saving : t.save}
          </Button>
        </div>
      </form>
    </dialog>
  );
}

function PriceInput({
  id,
  value,
  placeholder,
  invalid,
  onChange,
}: {
  id: string;
  value: string;
  placeholder?: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-ink-500">Rp</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        placeholder={placeholder ?? "25.000"}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => onChange(rupiah(event.target.value))}
        className={cn(control, controlState(invalid), "pl-11 tabular-nums")}
      />
      {/* Kept in sync for screen readers that read the value as digits. */}
      <span className="sr-only">{Number.isNaN(parseRupiah(value)) ? "" : formatIDR(parseRupiah(value))}</span>
    </div>
  );
}

function ChoiceGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold">{legend}</legend>
      {children}
    </fieldset>
  );
}

function Choice({
  name,
  checked,
  onChange,
  className,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex h-12 cursor-pointer items-center justify-center rounded-xl border-2 text-sm font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-400",
        checked ? "border-brand-500 bg-brand-50" : "border-brand-100 hover:border-brand-300",
        className,
      )}
    >
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onChange} />
      {children}
    </label>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-blush-700">
      {children}
    </p>
  );
}

function RemoveDialog({
  product,
  onClose,
  onRemoved,
}: {
  product: Product;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const ref = useModal();
  const titleId = useId();
  const [pending, startRemove] = useTransition();
  const [error, setError] = useState<ProductState["error"] | null>(null);
  const remove = () =>
    startRemove(async () => {
      const result = await deleteProductAction(product.slug).catch(failed);
      if (result.ok) onRemoved();
      else setError(result.error ?? "unavailable");
    });

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => pending && event.preventDefault()}
      className={cn(dialogClass, "max-w-md")}
    >
      <div className="p-6">
        <span className="grid size-12 place-items-center rounded-2xl bg-blush-100 text-blush-700">
          <Trash2 className="size-6" aria-hidden="true" />
        </span>
        <h2 id={titleId} className="mt-4 text-xl font-bold">
          {interpolate(t.removeTitle, { name: product.name })}
        </h2>
        <p className="mt-1.5 text-sm break-words text-ink-700">{t.removeText}</p>
        <SubmitError message={error ? t.errors[error] : null} className="mt-4" />
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" autoFocus disabled={pending} onClick={() => ref.current?.close()}>
            {t.cancel}
          </Button>
          <Button variant="pink" disabled={pending} onClick={remove}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {pending ? t.removing : t.remove}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
