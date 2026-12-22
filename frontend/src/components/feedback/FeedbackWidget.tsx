"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Bug, Lightbulb, MessageSquare, Star, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PixelIcon, PixelLoader } from "@/components/ui/Pixel";
import { cn } from "@/lib/cn";
import {
  FEEDBACK_AREAS,
  FEEDBACK_CATEGORIES,
  FEEDBACK_SEVERITIES,
  feedbackArea,
  feedbackHidden,
  PRODUCT_CONTEXT_MAX,
  PRODUCT_MESSAGE_MAX,
  PRODUCT_MIN_FILL_MS,
  type FeedbackCategory,
  type FeedbackSeverity,
} from "@/lib/product-feedback";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * O botão "Feedback" de todas as páginas e a janela que ele abre. É um <dialog> nativo: o navegador prende o foco,
 * fecha com Esc e devolve o foco ao botão. Fechar não apaga o que a pessoa escreveu; só o envio limpa.
 * Nada é guardado no navegador e nada vai para o analytics. Em inglês também no /pt, por decisão do produto.
 */

const ICONS = { experience: Star, problem: Bug, suggestion: Lightbulb, general: MessageSquare };

/** O texto principal de cada categoria e, onde existe, o campo opcional. */
const FIELDS: Record<FeedbackCategory, { message: string; optional?: boolean; hint: string; context?: string; contextHint?: string }> = {
  experience: { message: "Anything you'd like to add?", optional: true, hint: "What worked well, or what got in your way" },
  problem: { message: "What went wrong?", hint: "What you did, and what happened instead", context: "Additional context", contextHint: "Steps to repeat it, or what you expected to see" },
  suggestion: { message: "What would you like to see?", hint: "An idea, a feature or a change", context: "How would this help you?", contextHint: "What it would let you do" },
  general: { message: "Your feedback", hint: "Comments, observations, anything on your mind" },
};

const FOCUS_RING = "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]";
const CHOICE = cn("relative flex min-h-11 cursor-pointer items-center rounded-md border border-line-strong bg-card text-[15px] has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:shadow-[inset_0_0_0_1px_var(--accent)]", FOCUS_RING);
/** O radio cobre a opção inteira, invisível: o clique, o teclado e o leitor de tela usam o controle nativo. */
const HIDDEN_RADIO = "absolute inset-0 h-full w-full cursor-pointer opacity-0";
const TEXTAREA =
  "mt-1.5 block w-full resize-y rounded-md border border-line-strong bg-card px-3 py-2 text-base text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface aria-[invalid=true]:border-2 aria-[invalid=true]:border-critical";

type ErrorField = "rating" | "message" | "form";
const SEND_ERROR = "We couldn't send your feedback. Please try again.";

/** No celular, o botão só aparece depois de rolar um pouco: no topo ele cobriria o botão principal da página. Página que não rola mostra sempre. */
const TOP_ZONE = 160;
const pastTop = () => window.scrollY > TOP_ZONE || document.documentElement.scrollHeight - window.innerHeight <= TOP_ZONE;
function watchScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

function Optional() {
  return <span className="font-normal text-muted">(optional)</span>;
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-2 text-[15px] font-semibold text-critical">
      {children}
    </p>
  );
}

export function FeedbackWidget() {
  const pathname = usePathname() || "/";
  const id = useId();
  const visible = useSyncExternalStore(watchScroll, pastTop, () => false);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const openedAt = useRef(0);
  const sending = useRef(false);
  /** O id do envio: o mesmo enquanto o conteúdo não muda, para uma nova tentativa não gravar duas vezes. */
  const attempt = useRef({ content: "", id: "" });

  const [category, setCategory] = useState<FeedbackCategory | null>(null);
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");
  const [context, setContext] = useState("");
  const [severity, setSeverity] = useState<FeedbackSeverity | null>(null);
  const [website, setWebsite] = useState("");
  const [screen, setScreen] = useState<"desktop" | "mobile">("desktop");
  const [error, setError] = useState<{ field: ErrorField; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) doneHeading.current?.focus();
  }, [done]);

  const hidden = feedbackHidden(pathname);
  if (hidden) return null;

  const area = feedbackArea(pathname);
  const fields = category ? FIELDS[category] : null;
  const errorId = `${id}-error`;

  function open() {
    if (!openedAt.current) openedAt.current = Date.now();
    setScreen(window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop");
    dialog.current?.showModal();
  }

  /** Depois de um envio, a próxima abertura começa limpa. */
  function onClose() {
    if (!done) return;
    openedAt.current = 0;
    setCategory(null);
    setRating(0);
    setMessage("");
    setContext("");
    setSeverity(null);
    setDone(false);
  }

  function fail(field: ErrorField, text: string) {
    setError({ field, text });
    if (field !== "form") form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current || !category || !fields) return;
    if (category === "experience" && !rating) return fail("rating", "Choose a rating from 1 to 5 stars.");
    if (!fields.optional && !message.trim()) return fail("message", "Please write a sentence or two.");

    // só o que a categoria usa: o que foi digitado em outra categoria não vai junto
    const content = {
      category,
      rating: category === "experience" ? rating : undefined,
      message: message.trim() || undefined,
      context: (fields.context && context.trim()) || undefined,
      severity: (category === "problem" && severity) || undefined,
      area,
      screen,
    };
    const key = JSON.stringify(content);
    if (attempt.current.content !== key) attempt.current = { content: key, id: crypto.randomUUID() };

    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      // quem só toca numa estrela e envia pode ser mais rápido que o mínimo do servidor: espera o que falta, sem erro
      const early = PRODUCT_MIN_FILL_MS - (Date.now() - openedAt.current);
      if (early > 0) await new Promise((resolve) => setTimeout(resolve, early + 50));
      const response = await fetch("/api/product-feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // sem cookies e sem o endereço da página no Referer
        credentials: "omit",
        referrerPolicy: "no-referrer",
        body: JSON.stringify({ ...content, id: attempt.current.id, website, elapsedMs: Date.now() - openedAt.current }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await response.json().catch(() => ({}))) as { status?: string; error?: { message?: string } };
      if (response.ok && data.status === "received") setDone(true);
      else fail("form", data.error?.message || SEND_ERROR);
    } catch {
      fail("form", "We couldn't reach Pearcrow. Check your connection and try again. Your text is still here.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label="Feedback"
        lang="en-US"
        className={cn(
          "fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-card text-[14px] font-semibold text-ink shadow-raised transition-colors hover:bg-surface sm:right-6 sm:px-4 print:hidden",
          !visible && "max-sm:invisible",
        )}
      >
        <MessageSquare aria-hidden="true" className="h-4 w-4" />
        <span className="hidden sm:inline">Feedback</span>
      </button>

      <dialog
        ref={dialog}
        lang="en-US"
        aria-labelledby={`${id}-title`}
        onClose={onClose}
        onPointerDown={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="feedback-dialog m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-line bg-bg p-0 text-ink shadow-raised backdrop:bg-[rgba(11,31,18,0.55)] sm:m-auto sm:max-w-[560px] sm:rounded-2xl"
      >
        <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <h2 id={`${id}-title`} ref={doneHeading} tabIndex={-1} className="pt-1.5 text-xl focus:outline-none sm:text-2xl">
              {done ? "Feedback sent" : "Share your feedback"}
            </h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="-mr-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink">
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          {done ? (
            <div role="status">
              <p className="mt-3 flex items-start gap-3 text-[17px]">
                <PixelIcon name="pass" size={18} className="mt-1 text-success" />
                Thank you for helping us improve Pearcrow. Your feedback makes our product better.
              </p>
              <Button className="mt-6 w-full sm:w-auto" onClick={() => dialog.current?.close()}>
                Close
              </Button>
            </div>
          ) : (
            <form ref={form} onSubmit={submit} noValidate className="relative">
              <p className="mt-1 text-[15px] text-muted">Anonymous. No account or email needed.</p>

              <fieldset disabled={busy} className="mt-5">
                <legend className="sr-only">What kind of feedback is this?</legend>
                <div className="grid gap-2 min-[440px]:grid-cols-2">
                  {FEEDBACK_CATEGORIES.map((option) => {
                    const Icon = ICONS[option.value];
                    return (
                      <label key={option.value} className={cn(CHOICE, "gap-2.5 px-3 py-2 font-medium")}>
                        <input
                          type="radio"
                          name="category"
                          value={option.value}
                          checked={category === option.value}
                          onChange={() => (setCategory(option.value), setError(null))}
                          className={HIDDEN_RADIO}
                        />
                        <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-accent" />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {category && fields && (
                <>
                  {category === "experience" && (
                    <fieldset disabled={busy} className="mt-6" aria-describedby={error?.field === "rating" ? errorId : undefined}>
                      <legend className="font-semibold">How was your experience with Pearcrow?</legend>
                      <div className="mt-1.5 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((stars) => (
                          <label key={stars} className={cn("relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md hover:bg-surface", FOCUS_RING)}>
                            <input
                              type="radio"
                              name="rating"
                              value={stars}
                              checked={rating === stars}
                              onChange={() => (setRating(stars), setError(null))}
                              aria-label={`${stars} ${stars === 1 ? "star" : "stars"}`}
                              className={HIDDEN_RADIO}
                            />
                            <Star aria-hidden="true" className={cn("h-7 w-7", stars <= rating ? "fill-current text-accent" : "text-line-strong")} strokeWidth={1.75} />
                          </label>
                        ))}
                        <span aria-hidden="true" className="ml-2 text-[15px] tabular-nums text-muted">
                          {rating ? `${rating} of 5` : ""}
                        </span>
                      </div>
                      {error?.field === "rating" && <FieldError id={errorId}>{error.text}</FieldError>}
                    </fieldset>
                  )}

                  <label htmlFor={`${id}-message`} className="mt-6 block font-semibold">
                    {fields.message} {fields.optional && <Optional />}
                  </label>
                  <textarea
                    id={`${id}-message`}
                    name="message"
                    rows={4}
                    maxLength={PRODUCT_MESSAGE_MAX}
                    required={!fields.optional}
                    aria-invalid={error?.field === "message" || undefined}
                    aria-describedby={error?.field === "message" ? errorId : undefined}
                    value={message}
                    onChange={(event) => (setMessage(event.target.value), setError(null))}
                    disabled={busy}
                    placeholder={fields.hint}
                    className={TEXTAREA}
                  />
                  {error?.field === "message" && <FieldError id={errorId}>{error.text}</FieldError>}

                  {fields.context && (
                    <>
                      <label htmlFor={`${id}-context`} className="mt-5 block font-semibold">
                        {fields.context} <Optional />
                      </label>
                      <textarea
                        id={`${id}-context`}
                        name="context"
                        rows={2}
                        maxLength={PRODUCT_CONTEXT_MAX}
                        value={context}
                        onChange={(event) => (setContext(event.target.value), setError(null))}
                        disabled={busy}
                        placeholder={fields.contextHint}
                        className={TEXTAREA}
                      />
                    </>
                  )}

                  {category === "problem" && (
                    <fieldset disabled={busy} className="mt-5">
                      <legend className="font-semibold">
                        How severe is it? <Optional />
                      </legend>
                      <div className="mt-1.5 grid grid-cols-2 gap-2 min-[440px]:grid-cols-4">
                        {FEEDBACK_SEVERITIES.map((option) => (
                          <label key={option.value} className={cn(CHOICE, "justify-center px-2 font-medium")}>
                            <input type="radio" name="severity" value={option.value} checked={severity === option.value} onChange={() => setSeverity(option.value)} className={HIDDEN_RADIO} />
                            {option.label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  {/* só robô preenche */}
                  <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
                    <label htmlFor={`${id}-website`}>Website</label>
                    <input id={`${id}-website`} type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
                  </div>

                  <div className="mt-6 border-t border-line pt-4 text-sm text-muted">
                    <p>
                      <strong className="font-semibold text-ink">What we receive:</strong> your answers, the time, the section you&apos;re in ({FEEDBACK_AREAS[area]}) and your screen type ({screen}). We never store your name, IP address, cookies or the
                      page&apos;s full address.
                    </p>
                    <p className="mt-2">
                      Please leave out passwords, keys and personal details. Want a reply? Write to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. {" "}
                      <a href="/privacy" target="_blank" rel="noopener">
                        Privacy policy
                      </a>
                    </p>
                  </div>

                  {error?.field === "form" && <FieldError id={errorId}>{error.text}</FieldError>}

                  <Button type="submit" disabled={busy} className="mt-5 w-full sm:w-auto">
                    {busy ? (
                      <>
                        <PixelLoader />
                        Sending…
                      </>
                    ) : (
                      "Send feedback"
                    )}
                  </Button>
                </>
              )}
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
