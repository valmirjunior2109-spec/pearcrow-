import { STILLWORKS_URL } from "@/lib/founding";

/**
 * O script open source (pasta probe/ do repositório stillworks): a pessoa cola uma linha no app e abre com ?pearcrow.
 * A tag e o hash andam juntos: ao publicar uma versão nova, troque os dois (o README do script traz o hash).
 */
export const PROBE_TAG = "probe-v0.2.0";
const PROBE_INTEGRITY = "sha384-+cn8BIVPSjr5JiyVs+ejZf6WKTQ39NF6/z7TgvT6mp5ppbnc5GlpcGPD67dLAArS";
export const PROBE_SNIPPET = `<script src="https://cdn.jsdelivr.net/gh/valmirjunior2109-spec/stillworks@${PROBE_TAG}/probe/pearcrow.js"
        integrity="${PROBE_INTEGRITY}"
        crossorigin="anonymous"></script>`;
export const PROBE_URL = `${STILLWORKS_URL}/tree/main/probe#readme`;

/** Os tipos de problema e as partes do app do link /e, com os mesmos códigos e textos do script. Fora desta lista, nada é aceito. */
export const PROBE_CAUSES = {
  out_of_credits: { title: "Out of credits", why: "The provider says the account has no credit or quota left.", fix: "Check the balance and spending limit in the provider's dashboard. Show people a clear message when this happens." },
  rate_limit: { title: "Rate limit hit", why: "Too many requests in a short time, so this one was refused.", fix: "Retry with a growing delay, avoid duplicate calls (effects that run twice are a common cause), or raise the limit." },
  bad_key: { title: "API key rejected", why: "The key is missing, wrong or expired.", fix: "Check the environment variable in production, then redeploy. Keep secret keys on the server, never in browser code." },
  db_rule: { title: "Blocked by a database rule", why: "A row-level security policy refused this read or write.", fix: "Add a policy that allows this action for the right users. Don't turn row-level security off." },
  payment_declined: { title: "Payment refused", why: "The payment provider refused the charge.", fix: "Make sure the page tells the customer what happened and lets them try another card." },
  timeout: { title: "Took too long", why: "The server or a service behind it didn't answer in time.", fix: "Check the function's time limit in your host, and move slow work (such as AI calls) to streaming or the background." },
  server_error: { title: "The server crashed", why: "Your server failed while handling this request. The full reason is in its logs, not in the browser.", fix: "Open your host's logs for this route, at the time it happened." },
  no_response: { title: "No response", why: "The request never got an answer the page could read: CORS, a wrong address, an ad blocker or no connection.", fix: "Check the address and the server's CORS settings. Try again without browser extensions." },
  not_authorized: { title: "Not authorized", why: "The server refused this request. It's normal if you're signed out or typed a wrong password.", fix: "If you were signed in, check that the session is sent with the request and hasn't expired." },
  bad_request: { title: "Request refused", why: "The server didn't accept the data the page sent.", fix: "Compare the field names the page sends with the ones the server reads." },
  not_found: { title: "Address not found", why: "The page asked for something that isn't there.", fix: "Check that the route exists in production and that its name matches exactly." },
  missing_file: { title: "File didn't load", why: "A script, style or image of the page is missing or blocked.", fix: "Check that the file is in the deployed build and that its address is right." },
  js_crash: { title: "JavaScript crash", why: "Code in the page stopped with an error, so whatever came next didn't run.", fix: "Start from the error message. Data that hasn't loaded yet is a common cause." },
  hidden_text: { title: "Text you can't see", why: "The text has almost the same color as what is behind it.", fix: "Set the text and background colors together for this state (dark mode, hover, focus), then look at it again in a real browser." },
} as const;
export const PROBE_AREAS = { checkout: "Checkout", signup: "Sign-up", login: "Login", ai: "AI", request: "App", page: "Page" } as const;

export interface SharedProblem {
  cause: keyof typeof PROBE_CAUSES;
  area: keyof typeof PROBE_AREAS;
  status: number | null;
  count: number;
}

/** Lê o link compartilhado (/e?k=&a=&s=&n=). Só códigos fixos e números: texto livre na URL nunca aparece na página. */
export function parseSharedProblem(params: Record<string, string | string[] | undefined>): SharedProblem | null {
  const { k, a, s, n } = params;
  if (typeof k !== "string" || !Object.hasOwn(PROBE_CAUSES, k)) return null;
  const status = typeof s === "string" && /^[45]\d\d$/.test(s) ? Number(s) : null;
  const count = typeof n === "string" && /^[1-9]\d?$/.test(n) ? Number(n) : 1;
  return { cause: k as SharedProblem["cause"], area: typeof a === "string" && Object.hasOwn(PROBE_AREAS, a) ? (a as SharedProblem["area"]) : "request", status, count };
}

export function sharedProblemQuery({ cause, area, status, count }: SharedProblem): string {
  return new URLSearchParams({ k: cause, a: area, ...(status ? { s: String(status) } : {}), ...(count > 1 ? { n: String(count) } : {}) }).toString();
}

export function sharedProblemTitle({ cause, area, status }: SharedProblem): string {
  return `${PROBE_AREAS[area]}: ${PROBE_CAUSES[cause].title}${status ? ` (HTTP ${status})` : ""}`;
}
