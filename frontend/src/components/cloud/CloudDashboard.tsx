"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { CopyButton } from "@/components/check/CopyButton";
import { dashboardPath } from "@/components/cloud/CloudForms";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CLOUD_COPY } from "@/content/cloud";
import { AGENT_RULES } from "@/lib/agent-rules";
import { byUrgency, cloudReport, cloudSnippet, installPrompt, issueShareUrl, issueWhere, monthLimit, SOFT_CAUSES, testUrl, type CloudApp, type CloudIssue } from "@/lib/cloud";
import { INTL_LOCALE } from "@/lib/i18n";
import { PROBE_AREAS, PROBE_AREAS_PT, PROBE_CAUSES, PROBE_CAUSES_PT } from "@/lib/probe";
import { SUPPORT_EMAIL } from "@/lib/site";
import { WAITLIST_EMAIL_RE } from "@/lib/waitlist";

export interface CloudActions {
  resolve: (issue: string, resolved: boolean) => Promise<void>;
  alerts: (on: boolean) => Promise<void>;
  billing: () => Promise<void>;
  refresh: () => Promise<void>;
  newLink: () => Promise<void>;
  saveEmail: (email: string) => Promise<"sent" | "wait" | "confirmed" | "failed">;
  upgrade: () => Promise<void>;
  webhook: (url: string | null) => Promise<"ok" | "plan" | "invalid" | "failed">;
  /** false quando o plano não cobre mais um projeto */
  addProject: (url: string) => Promise<boolean>;
  /** false no último projeto de uma assinatura */
  remove: () => Promise<boolean>;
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

function Issue({ app, issue, now, actions, onError }: { app: CloudApp; issue: CloudIssue; now: number; actions: CloudActions | null; onError: (failed: boolean) => void }) {
  const t = CLOUD_COPY[app.locale].dash;
  const pt = app.locale === "pt";
  const cause = (pt ? PROBE_CAUSES_PT : PROBE_CAUSES)[issue.cause];
  const area = (pt ? PROBE_AREAS_PT : PROBE_AREAS)[issue.area];
  const [busy, setBusy] = useState(false);
  const when = (iso: string) => new Intl.DateTimeFormat(INTL_LOCALE[app.locale], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const soft = issue.test || SOFT_CAUSES.includes(issue.cause);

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
            {issue.test ? t.test.tag : `${area}: ${cause.title}`}
          </h3>
          <p className="mt-1 font-semibold">
            {t.times(issue.count)}, {t.visitors(issue.visitors)}
          </p>
          <p className="mt-1 text-[15px] text-muted" suppressHydrationWarning>
            {t.started} {when(issue.firstSeen)}. {t.last} {when(issue.lastSeen)}.
          </p>
          {issue.reopenedAt && !issue.resolvedAt && <p className="mt-1 text-[15px] font-semibold text-critical">{t.back}</p>}
          {soft && !issue.test && !issue.resolvedAt && <p className="mt-1 text-[15px] text-muted">{t.soft}</p>}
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
            {issue.action && (
              <p className="break-words">
                {t.action} {issue.action}
              </p>
            )}
            {issue.code && (
              <p className="break-words">
                {t.codeLabel} {issue.code}
              </p>
            )}
          </div>
          {issue.stack && (
            <details className="mt-2">
              <summary className="cursor-pointer py-2 text-[15px] font-semibold">{t.stack}</summary>
              <pre className="overflow-x-auto rounded-lg border border-line p-4 font-mono text-[13px]">{issue.stack}</pre>
            </details>
          )}
          {issue.test ? (
            <p className="mt-4 max-w-3xl font-semibold text-success">{t.test.worked}</p>
          ) : (
            <>
              <p className="mt-4 max-w-3xl">{cause.why}</p>
              <p className="mt-1 max-w-3xl text-muted">
                {t.tryThis} {cause.fix}
              </p>
            </>
          )}
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {!issue.resolvedAt && (
          <>
            <CopyButton text={() => cloudReport(app.host, [issue])} label={t.copyAgent} copiedLabel={t.install.copied} failedLabel={t.install.failed} variant="primary" />
            {!issue.test && <CopyButton text={() => issueShareUrl(issue)} label={t.share} copiedLabel={t.install.copied} failedLabel={t.install.failed} />}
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
  const [badge, setBadge] = useState(false);
  const snippet = cloudSnippet(app.key, badge);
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
      <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
        <input type="checkbox" checked={badge} onChange={(e) => setBadge(e.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--accent)]" />
        {t.badge}
      </label>
      <p className="mt-2 text-sm text-muted">{t.csp}</p>
    </>
  );
}

/** O botão que abre o app com ?pearcrow=test. A dica do que conferir só aparece depois do clique, se nada chegar. */
function TestEvent({ app }: { app: CloudApp }) {
  const t = CLOUD_COPY[app.locale].dash.test;
  const [clicked, setClicked] = useState(false);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!clicked) return;
    const timer = setTimeout(() => setLate(true), 10_000);
    return () => clearTimeout(timer);
  }, [clicked]);
  return (
    <>
      <a href={testUrl(app.url)} target="_blank" rel="noopener noreferrer" onClick={() => setClicked(true)} className={buttonClasses("primary", "lg", "mt-4 w-full sm:w-auto")}>
        {t.button}
      </a>
      <p role="status" className={late ? "mt-4 max-w-3xl font-semibold text-warning" : "sr-only"}>
        {late ? t.late : ""}
      </p>
    </>
  );
}

/** Um campo e um botão, com o erro e o resultado embaixo. */
function FieldForm({ label, submit, type, placeholder, onSubmit, children }: { label: string; submit: string; type: "email" | "url"; placeholder?: string; onSubmit: (value: string) => Promise<string | null>; children?: ReactNode }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (busy || !value.trim()) return;
    setBusy(true);
    setMessage(null);
    setMessage(await onSubmit(value.trim()));
    setBusy(false);
  }
  return (
    <form onSubmit={(e) => void send(e)} noValidate className="mt-4 max-w-xl">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
        <Input id={id} type={type === "email" ? "email" : "text"} inputMode={type} autoComplete={type === "email" ? "email" : "off"} autoCapitalize="none" spellCheck={false} maxLength={500} placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} disabled={busy} aria-describedby={`${id}-message`} className="min-w-0 flex-1" />
        <Button type="submit" variant="secondary" disabled={busy}>
          {submit}
        </Button>
      </div>
      <p id={`${id}-message`} role="alert" className={message ? "mt-2 font-semibold" : "sr-only"}>
        {message ?? ""}
      </p>
      {children}
    </form>
  );
}

/** Guardar o painel num e-mail. Até confirmar, nenhum alerta sai e o projeto tem data para ser apagado. */
function SaveDashboard({ app, actions }: { app: CloudApp; actions: CloudActions }) {
  const copy = CLOUD_COPY[app.locale];
  const t = copy.dash.save;
  const [again, setAgain] = useState(false);
  const date = app.deletedAt ? new Intl.DateTimeFormat(INTL_LOCALE[app.locale], { day: "numeric", month: "long" }).format(new Date(app.deletedAt)) : "";
  return (
    <section aria-labelledby="save-heading" className="mt-10 rounded-2xl border border-line-strong bg-card p-5 sm:p-7">
      <h2 id="save-heading" className="text-xl font-bold">
        {t.title}
      </h2>
      {app.email && !again ? (
        <>
          <p role="status" className="mt-2 max-w-2xl break-words font-semibold">
            {t.sent(app.email)}
          </p>
          <Button variant="ghost" onClick={() => setAgain(true)} className="-ml-4 mt-2 whitespace-normal">
            {t.again}
          </Button>
        </>
      ) : (
        <>
          <p className="mt-2 max-w-2xl text-muted" suppressHydrationWarning>
            {t.text(date)}
          </p>
          <FieldForm
            type="email"
            label={t.label}
            submit={t.submit}
            onSubmit={async (email) => {
              if (!WAITLIST_EMAIL_RE.test(email)) return copy.invalidEmail;
              try {
                const status = await actions.saveEmail(email);
                if (status === "wait") return t.wait;
                if (status === "failed") return t.failed;
                setAgain(false);
                return null;
              } catch {
                return copy.dash.actionFailed;
              }
            }}
          />
        </>
      )}
    </section>
  );
}

function download(file: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  link.download = file.split("/").pop() ?? file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** As regras para o agente de IA da pessoa, para copiar ou baixar. */
export function AgentRules({ locale }: { locale: CloudApp["locale"] }) {
  const t = CLOUD_COPY[locale].dash;
  return (
    <>
      <p className="mt-2 max-w-3xl text-muted">{t.rules.text}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <CopyButton text={AGENT_RULES[0].text} label={t.rules.copy} copiedLabel={t.install.copied} failedLabel={t.install.failed} />
        {AGENT_RULES.map(({ file, text }) => (
          <Button key={file} variant="ghost" onClick={() => download(file, text)} className="max-w-full !whitespace-normal break-all">
            {t.rules.download(file)}
          </Button>
        ))}
      </div>
      <p className="mt-3 max-w-3xl text-sm text-muted">{t.rules.note}</p>
    </>
  );
}

/** Pede confirmação antes de apagar: não dá para desfazer. */
function RemoveProject({ app, actions, onError }: { app: CloudApp; actions: CloudActions; onError: (failed: boolean) => void }) {
  const t = CLOUD_COPY[app.locale].dash.projects;
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const textId = useId();
  if (!asking)
    return (
      <Button variant="ghost" onClick={() => setAsking(true)} className="-ml-4 mt-3 !text-critical">
        {t.remove}
      </Button>
    );
  return (
    <div role="group" aria-labelledby={textId} className="mt-5 max-w-2xl rounded-lg border border-line-strong p-5">
      <p id={textId} role={blocked ? "alert" : undefined} className="break-words">
        {blocked ? t.subscription : t.removeText(app.host)}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {!blocked && (
          <Button
            variant="secondary"
            disabled={busy}
            className="w-full !text-critical sm:w-auto"
            onClick={() => {
              setBusy(true);
              onError(false);
              void actions
                .remove()
                .then((done) => setBlocked(!done))
                .catch(() => onError(true))
                .finally(() => setBusy(false));
            }}
          >
            {t.removeConfirm}
          </Button>
        )}
        <Button autoFocus variant="ghost" disabled={busy} onClick={() => setAsking(false)} className="w-full sm:w-auto">
          {t.cancel}
        </Button>
      </div>
    </div>
  );
}

/** Cancela o link do painel e manda outro por e-mail. Pede confirmação, porque a pessoa sai do painel. */
function NewLink({ app, busy, onConfirm }: { app: CloudApp; busy: boolean; onConfirm: () => void }) {
  const t = CLOUD_COPY[app.locale].dash.newLink;
  const [asking, setAsking] = useState(false);
  const textId = useId();
  if (!asking)
    return (
      <Button variant="ghost" onClick={() => setAsking(true)} className="-ml-4 mt-3 whitespace-normal">
        {t.button}
      </Button>
    );
  return (
    <div role="group" aria-labelledby={textId} className="mt-5 max-w-2xl rounded-lg border border-line-strong p-5">
      <p id={textId} className="break-words">
        {t.text(app.email ?? "")}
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
  const state = app.status === "ended" ? t.endedState : app.status === "paused" ? t.paused : app.connectedAt ? t.connected : t.waiting;

  const waiting = app.status === "active" && !app.connectedAt;
  const limit = monthLimit(app.plan);
  const number = (value: number) => value.toLocaleString(INTL_LOCALE[app.locale]);
  const [adding, setAdding] = useState(false);
  const [overLimit, setOverLimit] = useState(false);
  const [hookSaved, setHookSaved] = useState(false);

  const upgrade = actions && app.plan === "free" && app.status !== "ended" && (
    <Button variant="secondary" disabled={busy} onClick={() => void run(actions.upgrade)} className="mt-3 whitespace-normal">
      {t.pro.upgrade}
    </Button>
  );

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
      {items.map((issue) => (
        <Issue key={issue.id} app={app} issue={issue} now={now} actions={actions} onError={setFailed} />
      ))}
    </ul>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold sm:text-4xl">{app.host}</h1>
          <p role="status" className={`mt-2 flex items-center gap-2.5 font-semibold ${app.status === "active" && app.connectedAt ? "text-success" : "text-warning"}`}>
            <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full bg-current ${waiting ? "motion-safe:animate-pulse" : ""}`} />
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
      {app.status === "paused" && (
        <div className="mt-4">
          <p className="max-w-3xl">{t.pausedText}</p>
          {upgrade}
        </div>
      )}
      {app.plan === "pro" && app.cancelAt && (
        <p className="mt-4" suppressHydrationWarning>
          {t.cancels(new Intl.DateTimeFormat(INTL_LOCALE[app.locale], { dateStyle: "long" }).format(new Date(app.cancelAt)))}
        </p>
      )}
      {app.status === "active" && app.monthEvents >= limit * 0.8 && (
        <div className="mt-4">
          <p className={`max-w-3xl font-semibold ${app.monthEvents >= limit ? "text-critical" : ""}`}>{app.monthEvents >= limit ? t.full : t.pro.near(number(app.monthEvents), number(limit))}</p>
          {upgrade}
        </div>
      )}

      {waiting && (
        <section aria-labelledby="install-heading" className="mt-10">
          <h2 id="install-heading" className="text-2xl font-bold">
            {t.install.title}
          </h2>
          <Install app={app} />
          <h2 className="mt-10 text-2xl font-bold">{t.test.title}</h2>
          <p className="mt-2 max-w-3xl text-muted">{t.test.text}</p>
          <TestEvent app={app} />
          <p className="mt-4 max-w-3xl text-[15px] text-muted">{t.test.local}</p>
          <p className="mt-2 max-w-3xl text-[15px] text-muted">{t.install.help(SUPPORT_EMAIL)}</p>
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

      {actions && !app.emailConfirmed && <SaveDashboard app={app} actions={actions} />}

      {actions && (
        <section className="mt-12 border-t border-line pt-8">
          {app.status === "active" && app.emailConfirmed && (
            <>
              <label htmlFor={alertsId} className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
                <input id={alertsId} type="checkbox" checked={app.alertsOn} disabled={busy} onChange={(e) => void run(() => actions.alerts(e.target.checked))} className="h-5 w-5 accent-[var(--accent)]" />
                {t.alerts}
              </label>
              <p className="break-words text-[15px] text-muted">
                {t.alertsTo(app.email ?? "")}. {app.plan === "pro" ? t.pro.alertsPro : t.pro.alertsFree}
              </p>
            </>
          )}
          {app.status === "active" && <p className="mt-1 text-[15px] text-muted">{t.usage(number(app.monthEvents), number(limit))}.</p>}
          {app.status === "active" && app.plan === "free" && app.emailConfirmed && (
            <>
              <p className="mt-3 text-[15px]">{t.pro.alertsHook}</p>
              {upgrade}
            </>
          )}
          {app.plan === "pro" && app.status === "active" && (
            <div className="mt-8">
              <h3 className="text-lg font-bold">{t.hook.title}</h3>
              {app.webhookHost ? (
                <>
                  <p className="mt-1 break-words">{t.hook.on(app.webhookHost)}</p>
                  <p role="status" className={hookSaved ? "mt-1 font-semibold text-success" : "sr-only"}>
                    {hookSaved ? t.hook.saved : ""}
                  </p>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    className="-ml-4"
                    onClick={() => {
                      setHookSaved(false);
                      void run(async () => void (await actions.webhook(null)));
                    }}
                  >
                    {t.hook.off}
                  </Button>
                </>
              ) : (
                <>
                  <p className="mt-1 max-w-2xl text-muted">{t.hook.text}</p>
                  <FieldForm
                    type="url"
                    label={t.hook.label}
                    submit={t.hook.save}
                    onSubmit={async (url) => {
                      try {
                        const status = await actions.webhook(url);
                        setHookSaved(status === "ok");
                        return status === "invalid" ? t.hook.invalid : status === "failed" ? t.hook.failed : null;
                      } catch {
                        return t.actionFailed;
                      }
                    }}
                  />
                </>
              )}
            </div>
          )}

          <div className="mt-8">
            <h3 className="text-lg font-bold">{t.projects.title}</h3>
            <ul className="mt-2 grid gap-1">
              {app.projects.map((project) => (
                <li key={project.id} className="break-words">
                  {project.id === app.id ? (
                    <span className="inline-flex min-h-11 items-center">
                      {project.host} ({t.projects.current})
                    </span>
                  ) : (
                    // a chave vai no fragmento e a página é a mesma: um link comum recarrega o painel do outro projeto
                    <a href={dashboardPath(project.id, project.token)} className="inline-flex min-h-11 items-center font-semibold">
                      {project.host}
                      {project.status === "paused" ? ` (${t.paused.toLowerCase()})` : ""}
                    </a>
                  )}
                </li>
              ))}
            </ul>
            {overLimit ? (
              <div role="status">
                <p className="mt-2 font-semibold">{t.projects.limit}</p>
                {upgrade}
              </div>
            ) : adding ? (
              <FieldForm
                type="url"
                label={t.projects.label}
                submit={t.projects.add}
                placeholder="myapp.vercel.app"
                onSubmit={async (url) => {
                  try {
                    if (!(await actions.addProject(url))) setOverLimit(true);
                    return null;
                  } catch {
                    return t.actionFailed;
                  }
                }}
              />
            ) : (
              <Button variant="secondary" onClick={() => (app.plan === "free" ? setOverLimit(true) : setAdding(true))} className="mt-2">
                {t.projects.add}
              </Button>
            )}
          </div>

          {app.plan === "pro" && (
            <Button variant="secondary" disabled={busy} onClick={() => void run(actions.billing)} className="mt-8">
              {t.billing}
            </Button>
          )}
          {app.emailConfirmed && (
            <div>
              <NewLink app={app} busy={busy} onConfirm={() => void run(actions.newLink)} />
            </div>
          )}
          <div>
            <RemoveProject app={app} actions={actions} onError={setFailed} />
          </div>
          {app.connectedAt && app.status === "active" && (
            <details className="mt-6">
              <summary className="cursor-pointer py-2 font-semibold">{t.install.again}</summary>
              <Install app={app} />
            </details>
          )}
          <details className="mt-2">
            <summary className="cursor-pointer py-2 font-semibold">{t.rules.title}</summary>
            <AgentRules locale={app.locale} />
          </details>
        </section>
      )}
    </div>
  );
}
