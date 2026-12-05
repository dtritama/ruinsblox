"use client";

import { Camera, LoaderCircle, Shield } from "lucide-react";
import { useId, useRef, useState } from "react";

import { inputClass } from "@/components/checkout/form-parts";
import { interpolate } from "@/i18n/format";
import { useI18n } from "@/i18n/i18n-provider";
import { BACKUP_CODE_COUNT, cleanBackupCode } from "@/lib/validation";
import { cn } from "@/lib/utils";

type ReadState =
  { kind: "idle" } | { kind: "reading" } | { kind: "found"; count: number } | { kind: "none" | "failed" };

/**
 * Codes that look like Roblox backup codes in OCR text: 6–20 letters/digits with at least one digit
 * (so words like "Security" are skipped), each once, in reading order.
 */
function findCodes(text: string) {
  const codes: string[] = [];
  for (const word of text.split(/\s+/)) {
    const code = cleanBackupCode(word);
    if (code.length >= 6 && /\d/.test(code) && !codes.includes(code)) codes.push(code);
  }
  return codes;
}

/**
 * "Via Login": the buyer's 5 Roblox backup codes, typed or read from a screenshot. The photo is read
 * in the browser (tesseract.js, self-hosted in /ocr, loaded only when used) and never uploaded.
 */
export function BackupCodes({
  codes,
  onChange,
  error,
}: {
  codes: string[];
  onChange: (codes: string[]) => void;
  error?: string;
}) {
  const { dict } = useI18n();
  const t = dict.checkout.backupCodes;
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [read, setRead] = useState<ReadState>({ kind: "idle" });

  const setCode = (index: number, value: string) =>
    onChange(codes.map((code, i) => (i === index ? cleanBackupCode(value) : code)));

  const readPhoto = async (file: File) => {
    setRead({ kind: "reading" });
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr/core",
        langPath: "/ocr/lang",
        workerBlobURL: false,
      });
      try {
        const { data } = await worker.recognize(file);
        const found = findCodes(data.text);
        if (found.length === 0) {
          setRead({ kind: "none" });
          return;
        }
        // Empty boxes first, in order; codes already typed stay.
        const next = [...codes];
        let filled = 0;
        for (let i = 0; i < next.length && found.length > 0; i++) {
          if (next[i]) continue;
          next[i] = found.shift()!;
          filled++;
        }
        onChange(next);
        setRead(filled > 0 ? { kind: "found", count: filled } : { kind: "none" });
      } finally {
        await worker.terminate();
      }
    } catch (failure) {
      console.warn("[backup-codes] screenshot could not be read", failure);
      setRead({ kind: "failed" });
    }
  };

  const status =
    read.kind === "reading"
      ? t.reading
      : read.kind === "found"
        ? interpolate(t.found, { count: read.count })
        : read.kind === "none"
          ? t.none
          : read.kind === "failed"
            ? t.failed
            : null;

  return (
    <fieldset aria-describedby={`${id}-where`} className="mt-5">
      <legend className="text-sm font-semibold text-ink-900">
        {interpolate(t.title, { count: BACKUP_CODE_COUNT })}
      </legend>
      <p id={`${id}-where`} className="mt-1 text-xs leading-relaxed text-ink-500">
        {t.where}
      </p>
      <div className="mt-3 grid gap-2.5">
        {codes.map((code, index) => {
          const label = interpolate(t.label, { n: index + 1 });
          const invalid = Boolean(error) && code.length < 4;
          return (
            <div key={index} className="relative">
              <label htmlFor={`${id}-${index}`} className="sr-only">
                {label}
              </label>
              <Shield
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-brand-500"
                aria-hidden="true"
              />
              <input
                id={`${id}-${index}`}
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={24}
                placeholder={label}
                value={code}
                aria-invalid={invalid}
                onChange={(event) => setCode(index, event.target.value)}
                className={cn(
                  inputClass(invalid),
                  "pl-11 font-mono tracking-wider placeholder:font-sans placeholder:tracking-normal",
                )}
              />
            </div>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-blush-700">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex items-center gap-3 text-[11px] font-medium tracking-wider text-ink-500 uppercase">
        <span className="h-px flex-1 bg-brand-100" aria-hidden="true" />
        {t.or}
        <span className="h-px flex-1 bg-brand-100" aria-hidden="true" />
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void readPhoto(file);
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={read.kind === "reading"}
        aria-describedby={`${id}-photo`}
        className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50 px-4 py-3 text-sm font-semibold text-ink-900 transition-[border-color,transform] hover:border-brand-400 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none active:scale-[0.98] disabled:opacity-70"
      >
        {read.kind === "reading" ? (
          <LoaderCircle className="size-4 animate-spin text-brand-600 motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          <Camera className="size-4 text-brand-600" aria-hidden="true" />
        )}
        {t.upload}
      </button>
      <p id={`${id}-photo`} className="mt-1.5 text-center text-xs text-ink-500">
        {t.private}
      </p>
      <p
        aria-live="polite"
        className={cn(
          "mt-1.5 text-center text-xs font-medium",
          read.kind === "found" ? "text-brand-700" : read.kind === "reading" ? "text-ink-500" : "text-blush-700",
          !status && "sr-only",
        )}
      >
        {status}
      </p>
    </fieldset>
  );
}
