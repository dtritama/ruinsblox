"use client";

import { Check, Copy, Eye, EyeOff, KeyRound } from "lucide-react";
import { useState, useTransition } from "react";

import { adminCopy } from "@/app/admin/copy";
import { revealLoginAction } from "@/server/admin/login-actions";

const t = adminCopy.viaLogin;

const smallButton =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-white px-3 text-sm font-semibold text-ink-900 transition-colors hover:border-blush-300 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none active:scale-[0.97] disabled:opacity-60";

/** "Via Login" order: the password stays on the server until an admin presses "Lihat password". */
export function LoginReveal({ orderId, username }: { orderId: string; username: string }) {
  const [password, setPassword] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const reveal = () =>
    startTransition(async () => {
      setFailed(false);
      const result = await revealLoginAction(orderId).catch(() => ({ error: true }) as const);
      if ("password" in result) setPassword(result.password);
      else setFailed(true);
    });

  const copy = async () => {
    if (password === null) return;
    await navigator.clipboard.writeText(password).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
      <div className="mt-3 flex flex-wrap gap-2">
        {password === null ? (
          <button type="button" onClick={reveal} disabled={pending} className={smallButton}>
            <Eye className="size-4 text-brand-600" aria-hidden="true" />
            {pending ? t.loading : t.reveal}
          </button>
        ) : (
          <>
            <button type="button" onClick={copy} className={smallButton}>
              {copied ? (
                <Check className="size-4 text-brand-600" aria-hidden="true" />
              ) : (
                <Copy className="size-4 text-brand-600" aria-hidden="true" />
              )}
              <span aria-live="polite">{copied ? t.copied : t.copy}</span>
            </button>
            <button type="button" onClick={() => setPassword(null)} className={smallButton}>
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
