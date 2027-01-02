"use client";

import { useId, useState } from "react";
import { CopyButton } from "@/components/check/CopyButton";
import { Button } from "@/components/ui/Button";
import { CLOUD_COPY } from "@/content/cloud";
import { byUrgency, CLOUD_MONTH_LIMIT, cloudReport, cloudSnippet, installPrompt, issueShareUrl, issueWhere, SOFT_CAUSES, type CloudApp, type CloudIssue } from "@/lib/cloud";
import { INTL_LOCALE } from "@/lib/i18n";
import { PROBE_AREAS, PROBE_AREAS_PT, PROBE_CAUSES, PROBE_CAUSES_PT } from "@/lib/probe";

export interface CloudActions {
  resolve: (issue: string, resolved: boolean) => Promise<void>;
  alerts: (on: boolean) => Promise<void>;
  billing: () => Promise<void>;
  refresh: () => Promise<void>;
  newLink: () => Promise<void>;
}

/** Os últimos 14 dias em barras. O texto de cada dia vai para quem usa leitor de tela e aparece ao passar o mouse. */
function Days({ issue, now, locale }: { issue: CloudIssue; now: number; locale: CloudApp["locale"] }) {
  const t = CLOUD_COPY[locale].dash;
  const days = Array.from({ length: 14 }, (_, i) => new Date(now - (13 - i) * 86_400_000).toISOString().slice(0, 10));
  const max = Math.max(1, ...days.map((d) => issue.days[d] ?? 0));
  const format = new Intl.DateTimeFormat(INTL_LOCALE[locale], { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <figure className="w-full sm:w-56">
      <ol className="flex h-12 items-end gap-[3px] border-b border-line-strong">
        {days.map((day) => {
          const count = issue.days[day] ?? 0;
          const label = t.day(format.format(new Date(`${day}T12:00:00Z`)), count);
          return (
            <li key={day} title={label} className="flex h-full flex-1 items-end">
              <span className="sr-only">{label}</span>
              {count > 0 && <span aria-hidden="true" className="w-full rounded-t-sm bg-critical" style={{ height: `${Math.max(8, (count / max) * 100)}%` }} />}
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-1 text-[13px] text-muted">{t.chart}</figcaption>
    </figure>
  );
}

function Issue({ app, issue, now, first, actions, onError }: { app: CloudApp; issue: CloudIssue; now: number; first: boolean; actions: CloudActions | null; onError: (failed: boolean) => void }) {
  const t = CLOUD_COPY[app.locale].dash;
  const pt = app.locale === "pt";
  const cause = (pt ? PROBE_CAUSES_PT : PROBE_CAUSES)[issue.cause];
  const area = (pt ? PROBE_AREAS_PT : PROBE_AREAS)[issue.area];
  const [busy, setBusy] = useState(false);
  const when = (iso: string) => new Intl.DateTimeFormat(INTL_LOCALE[app.locale], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const soft = SOFT_CAUSES.includes(issue.cause);

  async function toggle() {
    setBusy(true);
    onError(false);
    try {
      await actions?.resolve(issue.id, !issue.resolvedAt);
    } catch {
      onError(true);
    }
    setBusy(false);
  }

  return (
    <li className="py-7">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 flex-1 basis-80">
          <h3 className={`text-lg font-bold ${issue.resolvedAt ? "" : soft ? "text-warning" : "text-critical"}`}>
            {area}: {cause.title}
          </h3>
          <p className="mt-1 font-semibold">
            {t.times(issue.count)}, {t.visitors(issue.visitors)}
          </p>
          <p className="mt-1 text-[15px] text-muted" suppressHydrationWarning>
            {t.started} {when(issue.firstSeen)}. {t.last} {when(issue.lastSeen)}.
          </p>
          {issue.reopenedAt && !issue.resolvedAt && <p className="mt-1 text-[15px] font-semibold text-critical">{t.back}</p>}
          {soft && !issue.resolvedAt && <p className="mt-1 text-[15px] text-muted">{t.soft}</p>}
        </div>
        <Days issue={issue} now={now} locale={app.locale} />
      </div>
      {!issue.resolvedAt && (
        <>
          <div className="mt-4 grid gap-1 rounded-lg bg-accent-soft p-4 font-mono text-[13px]">
            {issue.route && <p className="break-words font-bold">{issueWhere(issue)}</p>}
            {issue.message && <p className="break-words">{issue.message}</p>}
            <p className="break-words">
              {t.page} {issue.page}
            </p>
          </div>
          <p className="mt-4 max-w-3xl">{cause.why}</p>
          <p className="mt-1 max-w-3xl text-muted">
            {t.tryThis} {cause.fix}
          </p>
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {!issue.resolvedAt && (
          <>
            <CopyButton text={() => cloudReport(app.host, [issue])} label={t.copyAgent} copiedLabel={t.install.copied} failedLabel={t.install.failed} variant={first ? "primary" : "secondary"} />
            <CopyButton text={() => issueShareUrl(issue)} label={t.share} copiedLabel={t.install.copied} failedLabel={t.install.failed} variant="ghost" />
          </>
        )}
        {actions && (
          <Button variant="ghost" onClick={() => void toggle()} disabled={busy}>
            {issue.resolvedAt ? t.reopen : t.resolve}
          </Button>
        )}
      </div>
    </li>
  );
}

function Install({ app }: { app: CloudApp }) {
  const t = CLOUD_COPY[app.locale].dash.install;
  const snippet = cloudSnippet(app.key);
  return (
    <>
      <p className="mt-2 max-w-3xl text-muted">{t.text}</p>
      <pre tabIndex={0} aria-label={t.again} className="mt-4 overflow-x-auto rounded-lg border border-line-strong bg-card p-4 font-mono text-[13px] text-ink">
        <code>{snippet}</code>
      </pre>
      <div className="mt-4 flex flex-wrap gap-3">
        <CopyButton text={installPrompt(snippet)} label={t.ai} copiedLabel={t.copied} failedLabel={t.failed} variant="primary" />
        <CopyButton text={snippet} label={t.copy} copiedLabel={t.copied} failedLabel={t.failed} />
      </div>
      <p className="mt-4 text-sm text-muted">{t.csp}</p>
    </>
  );
}

/** Cancela o link do painel e manda outro por e-mail. Pede confirmação, porque a pessoa sai do painel. */
function NewLink({ app, busy, onConfirm }: { app: CloudApp; busy: boolean; onConfirm: () => void }) {
  const t = CLOUD_COPY[app.locale].dash.newLink;
  const [asking, setAsking] = useState(false);
  const textId = useId();
  if (!asking)
    return (
      <Button variant="ghost" onClick={() => setAsking(true)} className="mt-3 whitespace-normal">
        {t.button}
      </Button>
    );
  return (
    <div role="group" aria-labelledby={textId} className="mt-5 max-w-2xl rounded-lg border border-line-strong p-5">
      <p id={textId} className="break-words">
        {t.text(app.email)}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button autoFocus disabled={busy} onClick={onConfirm} className="w-full !whitespace-normal sm:w-auto">
          {t.confirm}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setAsking(false)} className="w-full sm:w-auto">
          {t.cancel}
        </Button>
      </div>
    </div>
  );
}

/** O painel de um app. Sem `actions`, é o exemplo público: mesmos componentes, dados inventados. */
export function CloudDashboard({ app, issues, now, actions }: { app: CloudApp; issues: CloudIssue[]; now: number; actions: CloudActions | null }) {
  const t = CLOUD_COPY[app.locale].dash;
  const alertsId = useId();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const open = byUrgency(issues.filter((i) => !i.resolvedAt));
  const fixed = issues.filter((i) => i.resolvedAt);
  const state = app.status === "ended" ? t.endedState : app.connectedAt ? t.connected : t.waiting;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  const list = (items: CloudIssue[]) => (
    <ul className="divide-y divide-line">
      {items.map((issue, index) => (
        <Issue key={issue.id} app={app} issue={issue} now={now} first={index === 0} actions={actions} onError={setFailed} />
      ))}
    </ul>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold sm:text-4xl">{app.host}</h1>
          <p role="status" className={`mt-2 font-semibold ${app.status !== "ended" && app.connectedAt ? "text-success" : "text-warning"}`}>
            {state}
          </p>
        </div>
        {actions && (
          <Button variant="secondary" disabled={busy} onClick={() => void run(actions.refresh)}>
            {t.refresh}
          </Button>
        )}
      </div>
      <p role="alert" className={failed ? "mt-4 font-semibold text-critical" : "sr-only"}>
        {failed ? t.actionFailed : ""}
      </p>
      {app.status === "ended" && <p className="mt-4 max-w-3xl">{t.ended}</p>}
      {app.status === "active" && app.cancelAt && (
        <p className="mt-4" suppressHydrationWarning>
          {t.cancels(new Intl.DateTimeFormat(INTL_LOCALE[app.locale], { dateStyle: "long" }).format(new Date(app.cancelAt)))}
        </p>
      )}
      {app.monthEvents >= CLOUD_MONTH_LIMIT && <p className="mt-4 font-semibold text-critical">{t.full}</p>}

      {!app.connectedAt && app.status === "active" && (
        <section aria-labelledby="install-heading" className="mt-10">
          <h2 id="install-heading" className="text-2xl font-bold">
            {t.install.title}
          </h2>
          <Install app={app} />
          <p className="mt-4 font-semibold">{t.install.help}</p>
        </section>
      )}

      {(app.connectedAt || issues.length > 0) && (
        <section aria-labelledby="open-heading" className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <h2 id="open-heading" className="text-2xl font-bold">
              {open.length ? t.open(open.length) : issues.length ? t.noneOpen : state}
            </h2>
            {open.length > 1 && <CopyButton text={() => cloudReport(app.host, open)} label={t.copyAll} copiedLabel={t.install.copied} failedLabel={t.install.failed} />}
          </div>
          {open.length > 1 && <p className="mt-5 text-lg font-semibold">{t.first((app.locale === "pt" ? PROBE_AREAS_PT : PROBE_AREAS)[open[0].area], t.visitors(open[0].visitors))}</p>}
          {open.length === 0 && fixed.length > 0 && <p className="mt-5 text-lg font-semibold text-success">{t.fixedCount(fixed.length)}</p>}
          {issues.length === 0 ? <p className="mt-5 text-lg">{t.none}</p> : list(open)}
        </section>
      )}
      {fixed.length > 0 && (
        <details className="mt-6 border-t border-line pt-4">
          <summary className="cursor-pointer py-2 text-lg font-bold">
            {t.fixed} ({fixed.length})
          </summary>
          {list(fixed)}
        </details>
      )}

      {actions && (
        <section className="mt-12 border-t border-line pt-8">
          {app.status === "active" && (
            <>
              <label htmlFor={alertsId} className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
                <input id={alertsId} type="checkbox" checked={app.alertsOn} disabled={busy} onChange={(e) => void run(() => actions.alerts(e.target.checked))} className="h-5 w-5 accent-[var(--accent)]" />
                {t.alerts}
              </label>
              <p className="text-[15px] text-muted">
                {t.alertsTo(app.email)}. {t.usage(app.monthEvents)}.
              </p>
            </>
          )}
          <Button variant="secondary" disabled={busy} onClick={() => void run(actions.billing)} className="mt-5">
            {t.billing}
          </Button>
          <div>
            <NewLink app={app} busy={busy} onConfirm={() => void run(actions.newLink)} />
          </div>
          {app.connectedAt && app.status === "active" && (
            <details className="mt-6">
              <summary className="cursor-pointer py-2 font-semibold">{t.install.again}</summary>
              <Install app={app} />
            </details>
          )}
        </section>
      )}
    </div>
  );
}
