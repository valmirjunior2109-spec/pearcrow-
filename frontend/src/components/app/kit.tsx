"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { AlertTriangle, CircleAlert, CircleCheck, CircleDashed, CircleMinus, TrendingDown, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { HEALTH_LABELS, type Health } from "@/lib/agency/calc";
import { PERIODS, type PeriodKey } from "@/lib/agency/dates";
import { friendlyError } from "@/lib/agency/data";

/** The small set of pieces every page of the app is built from. */

export function PageHeader({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="break-words text-2xl font-bold sm:text-[28px]">{title}</h1>
        {description && <div className="mt-1 max-w-prose text-[15px] text-muted">{description}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, action, children, className, flush }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn("min-w-0 rounded-lg border border-line bg-card", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-5">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={flush ? "pt-2" : "p-4 sm:p-5"}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: "bad" }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-card p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={cn("mt-1 truncate text-2xl font-semibold tabular-nums tracking-tight", tone === "bad" && "text-critical")}>{value}</p>
      {note && <p className="mt-1 text-[13px] text-muted">{note}</p>}
    </div>
  );
}

const HEALTH_STYLE: Record<Health, { className: string; Icon: typeof CircleCheck }> = {
  loss: { className: "bg-critical-soft text-critical", Icon: TrendingDown },
  low: { className: "bg-critical-soft text-critical", Icon: AlertTriangle },
  watch: { className: "bg-warning-soft text-warning", Icon: CircleMinus },
  healthy: { className: "bg-success-soft text-success", Icon: CircleCheck },
  nocost: { className: "bg-surface text-muted", Icon: CircleAlert },
  idle: { className: "bg-surface text-muted", Icon: CircleDashed },
};
export function HealthBadge({ health }: { health: Health }) {
  const { className, Icon } = HEALTH_STYLE[health];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold", className)}>
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      {HEALTH_LABELS[health]}
    </span>
  );
}

/* ---------------------------------------------------------------- tables */

export function Table({ label, head, children }: { label: string; head: (string | { label: string; right?: boolean; hidden?: boolean; className?: string })[]; children: ReactNode }) {
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full border-collapse text-[15px]">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            {head.map((cell, index) => {
              const { label: text, right, hidden, className } = typeof cell === "string" ? { label: cell, right: false, hidden: false, className: undefined } : { right: false, hidden: false, className: undefined, ...cell };
              return (
                <th key={index} scope="col" className={cn("whitespace-nowrap border-b border-line px-4 py-2 text-[13px] font-medium text-muted sm:px-5", right ? "text-right" : "text-left", className)}>
                  {text && !hidden ? text : <span className="sr-only">{text || "Actions"}</span>}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="[&>tr:last-child>td]:border-b-0">{children}</tbody>
      </table>
    </div>
  );
}
export function Td({ children, right, className }: { children?: ReactNode; right?: boolean; className?: string }) {
  return <td className={cn("border-b border-line px-4 py-3 align-middle sm:px-5", right && "whitespace-nowrap text-right tabular-nums", className)}>{children}</td>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-[15px] text-muted">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
export function Loading() {
  return (
    <p role="status" className="px-5 py-10 text-center text-[15px] text-muted">
      Loading…
    </p>
  );
}
export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-md bg-critical-soft px-4 py-3 text-[15px] font-semibold text-critical">
      {children}
    </p>
  );
}

/** A filled bar for hours used of hours available. The numbers are always written next to it. */
export function Meter({ used, total, label }: { used: number; total: number; label: string }) {
  const ratio = total > 0 ? used / total : 0;
  return (
    <div role="meter" aria-label={label} aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${Math.round(ratio * 100)}%`} className="h-2 w-full overflow-hidden rounded-full bg-surface-strong">
      <div className={cn("h-full rounded-full", ratio > 1 ? "bg-critical" : ratio >= 0.8 ? "bg-warning" : "bg-accent")} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
    </div>
  );
}

/* ---------------------------------------------------------------- forms */

export const FIELD =
  "min-h-11 w-full rounded-md border border-line-strong bg-card px-3 text-base text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string, hintId: string | undefined) => ReactNode }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-[15px] font-medium">
        {label}
      </label>
      {children(id, hintId)}
      {hint && (
        <p id={hintId} className="mt-1 text-[13px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
export function TextField({ label, hint, className, ...props }: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} hint={hint}>
      {(id, hintId) => <input id={id} aria-describedby={hintId} className={cn(FIELD, className)} {...props} />}
    </Field>
  );
}
export function NumberField(props: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return <TextField type="number" inputMode="decimal" step="0.01" min="0" {...props} />;
}
export function SelectField({ label, hint, children, ...props }: { label: string; hint?: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field label={label} hint={hint}>
      {(id, hintId) => (
        <select id={id} aria-describedby={hintId} className={FIELD} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}
export function CheckField({ label, hint, ...props }: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-[15px]">
      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--action)]" {...props} />
      <span>
        {label}
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function PeriodSelect({ value, onChange }: { value: PeriodKey; onChange: (value: PeriodKey) => void }) {
  return (
    <select aria-label="Period" value={value} onChange={(event) => onChange(event.target.value as PeriodKey)} className={cn(FIELD, "!w-auto pr-8")}>
      {PERIODS.map((p) => (
        <option key={p.value} value={p.value}>
          {p.label}
        </option>
      ))}
    </select>
  );
}

/** "" → null, so an empty optional field is stored as "not set" and never as zero. */
export function text(form: FormData, name: string): string | null {
  return String(form.get(name) ?? "").trim() || null;
}
export function number(form: FormData, name: string): number | null {
  const raw = text(form, name);
  return raw === null ? null : Number(raw);
}

type Result = { error: { message: string; code?: string } | null } | void;

/** Runs a save, keeps the button busy and turns database errors into readable ones. */
export function useSave() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => PromiseLike<Result>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (result?.error) throw result.error;
      return true;
    } catch (reason) {
      setError(friendlyError(reason as Error));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

/** A dialog with a form. `save` returns the database result; on success the dialog closes. */
export function FormDialog({ title, submit = "Save", save, onSaved, onClose, children, danger }: { title: string; submit?: string; save: (form: FormData) => PromiseLike<Result>; onSaved: () => PromiseLike<void> | void; onClose: () => void; children: ReactNode; danger?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { busy, error, run } = useSave();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (await run(() => save(form))) {
      await onSaved();
      onClose();
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-xl border border-line bg-card p-0 text-ink shadow-raised backdrop:bg-black/50"
    >
      <form onSubmit={onSubmit} className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink">
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 space-y-4">{children}</div>
        <div className="mt-5 space-y-4">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className={danger ? "border-transparent !bg-critical !text-bg" : undefined}>
              {busy ? "Saving…" : submit}
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

/** A delete confirmation that says exactly what goes away. */
export function ConfirmDialog({ title, children, confirm = "Delete", action, onDone, onClose }: { title: string; children: ReactNode; confirm?: string; action: () => PromiseLike<Result>; onDone: () => PromiseLike<void> | void; onClose: () => void }) {
  return (
    <FormDialog title={title} submit={confirm} danger save={action} onSaved={onDone} onClose={onClose}>
      <div className="text-[15px]">{children}</div>
    </FormDialog>
  );
}

export function RowButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink">
      {children}
    </button>
  );
}
