"use client";

import { Check, Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { useState, useTransition } from "react";

import { adminCopy } from "@/app/admin/copy";
import { interpolate } from "@/i18n/format";
import { revealLoginAction } from "@/server/admin/login-actions";

const t = adminCopy.viaLogin;

const smallButton =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-white px-3 text-sm font-semibold text-ink-900 transition-colors hover:border-blush-300 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none active:scale-[0.97] disabled:opacity-60";

/** "Via Login" order: the password stays on the server until an admin presses "Lihat password". */
export function LoginReveal({ orderId, username }: { orderId: string; username: string }) {
  const [password, setPassword] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reveal = () =>
    startTransition(async () => {
      setFailed(false);
      const result = await revealLoginAction(orderId).catch(() => ({ error: true }) as const);
      if ("password" in result) {
        setPassword(result.password);
        setCodes(result.backupCodes);
      } else setFailed(true);
    });

  const copy = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value).catch(() => undefined);
    setCopied(key);
    setTimeout(() => setCopied((current) => (current === key ? null : current)), 1500);
  };
  const hide = () => {
    setPassword(null);
    setCodes([]);
  };

  return (
    <div>
      <dl className="grid gap-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-500">{t.username}</dt>
          <dd className="font-mono font-semibold break-all text-ink-900">{username}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-500">{t.password}</dt>
          <dd className="font-mono font-semibold break-all text-ink-900">
            {password === null ? "••••••••" : password}
          </dd>
        </div>
      </dl>
      {password !== null && codes.length > 0 ? (
        <div className="mt-3">
          <p className="text-sm text-ink-500">{t.codes}</p>
          <ol className="mt-1.5 grid gap-1.5">
            {codes.map((code, index) => (
              <li key={index} className="flex items-center gap-2">
                <span className="w-5 text-right text-xs text-ink-500 tabular-nums">{index + 1}.</span>
                <span className="flex-1 font-mono font-semibold tracking-wider break-all text-ink-900">{code}</span>
                <button
                  type="button"
                  onClick={() => copy(code, `code-${index}`)}
                  aria-label={interpolate(t.copyCode, { n: index + 1 })}
                  className="grid size-11 place-items-center rounded-xl text-ink-500 hover:bg-brand-50 hover:text-ink-900 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
                >
                  {copied === `code-${index}` ? (
                    <Check className="size-4 text-brand-600" aria-hidden="true" />
                  ) : (
                    <Copy className="size-4" aria-hidden="true" />
                  )}
                </button>
              </li>
            ))}
          </ol>
        </div>
      ) : password !== null ? (
        <p className="mt-3 text-sm text-ink-500">{t.noCodes}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {password === null ? (
          <button type="button" onClick={reveal} disabled={pending} className={smallButton}>
            <Eye className="size-4 text-brand-600" aria-hidden="true" />
            {pending ? t.loading : t.reveal}
          </button>
        ) : (
          <>
            <button type="button" onClick={() => copy(password, "password")} className={smallButton}>
              {copied === "password" ? (
                <Check className="size-4 text-brand-600" aria-hidden="true" />
              ) : (
                <Copy className="size-4 text-brand-600" aria-hidden="true" />
              )}
              <span aria-live="polite">{copied === "password" ? t.copied : t.copy}</span>
            </button>
            <button type="button" onClick={hide} className={smallButton}>
              <EyeOff className="size-4 text-brand-600" aria-hidden="true" />
              {t.hide}
            </button>
          </>
        )}
      </div>
      {failed ? (
        <p role="alert" className="mt-2 text-sm font-medium text-blush-700">
          {t.error}
        </p>
      ) : null}
      <p className="mt-3 flex gap-1.5 text-xs text-ink-500">
        <KeyRound className="mt-0.5 size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
        {t.hint}
      </p>
    </div>
  );
}
