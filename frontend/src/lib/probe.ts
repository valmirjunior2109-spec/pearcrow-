import { STILLWORKS_URL } from "@/lib/founding";

/**
 * O script open source (pasta probe/ do repositório stillworks): a pessoa cola uma linha no app e abre com ?pearcrow.
 * O commit (ou a tag) e o hash andam juntos: ao publicar uma versão nova, troque os dois.
 */
/** A versão 0.3.1, pelo commit: a tag dela ainda não existe no stillworks. */
const PROBE_REF = "8bdda356e6fffd60d3ce7f28b95846b6d533f816";
const PROBE_INTEGRITY = "sha384-gcOM/k3EjFbkA1wK7ZP5psHe7gr4OunWUcm4tZ2ksP2EdRRrJCUBbtzCit5IGzc7";
export const PROBE_SNIPPET = `<script src="https://cdn.jsdelivr.net/gh/valmirjunior2109-spec/stillworks@${PROBE_REF}/probe/pearcrow.js"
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
  dead_click: { title: "Button that does nothing", why: "Someone clicked it several times in a row and the page didn't react.", fix: "Check that the click handler is attached and that its errors are shown. If it is waiting for something, show that on the button." },
  hidden_text: { title: "Text you can't see", why: "The text has almost the same color as what is behind it.", fix: "Set the text and background colors together for this state (dark mode, hover, focus), then look at it again in a real browser." },
} as const;
/** O título e o que tentar em português, para o painel do Cloud (o painel do script é só em inglês). */
export const PROBE_CAUSES_PT: Record<keyof typeof PROBE_CAUSES, { title: string; why: string; fix: string }> = {
  out_of_credits: { title: "Sem créditos", why: "O provedor diz que a conta não tem mais crédito ou cota.", fix: "Confira o saldo e o limite de gasto no painel do provedor. Mostre uma mensagem clara quando isso acontecer." },
  rate_limit: { title: "Limite de uso atingido", why: "Foram pedidos demais em pouco tempo, então este foi recusado.", fix: "Tente de novo com uma espera crescente, evite chamadas repetidas (efeitos que rodam duas vezes são comuns) ou aumente o limite." },
  bad_key: { title: "Chave de API recusada", why: "A chave está faltando, errada ou vencida.", fix: "Confira a variável de ambiente em produção e publique de novo. Chaves secretas ficam no servidor, nunca no código do navegador." },
  db_rule: { title: "Bloqueado por uma regra do banco", why: "Uma regra de segurança por linha (RLS) recusou esta leitura ou gravação.", fix: "Crie uma regra que permita esta ação para os usuários certos. Não desligue a segurança por linha." },
  payment_declined: { title: "Pagamento recusado", why: "O provedor de pagamento recusou a cobrança.", fix: "Confira se a página conta ao cliente o que houve e deixa tentar outro cartão." },
  timeout: { title: "Demorou demais", why: "O servidor, ou um serviço por trás dele, não respondeu a tempo.", fix: "Confira o limite de tempo da função na hospedagem e passe o trabalho lento (como chamadas de IA) para streaming ou segundo plano." },
  server_error: { title: "O servidor quebrou", why: "Seu servidor falhou ao tratar este pedido. O motivo completo está nos logs dele, não no navegador.", fix: "Abra os logs desta rota na sua hospedagem, no horário em que aconteceu." },
  no_response: { title: "Sem resposta", why: "O pedido não teve uma resposta que a página pudesse ler: CORS, endereço errado, bloqueador de anúncios ou falta de conexão.", fix: "Confira o endereço e as regras de CORS do servidor. Teste sem extensões no navegador." },
  not_authorized: { title: "Sem autorização", why: "O servidor recusou este pedido. É normal com a pessoa deslogada ou com a senha errada.", fix: "Se a pessoa estava logada, confira se a sessão vai junto no pedido e se não venceu." },
  bad_request: { title: "Pedido recusado", why: "O servidor não aceitou os dados que a página mandou.", fix: "Compare os nomes dos campos que a página manda com os que o servidor lê." },
  not_found: { title: "Endereço não encontrado", why: "A página pediu algo que não existe.", fix: "Confira se a rota existe em produção e se o nome é exatamente o mesmo." },
  missing_file: { title: "Arquivo não carregou", why: "Um script, estilo ou imagem da página está faltando ou bloqueado.", fix: "Confira se o arquivo está na versão publicada e se o endereço está certo." },
  js_crash: { title: "Erro de JavaScript", why: "Um código da página parou com erro, e o que vinha depois não rodou.", fix: "Comece pela mensagem de erro. Dados que ainda não carregaram são uma causa comum." },
  dead_click: { title: "Botão que não faz nada", why: "Alguém clicou várias vezes seguidas e a página não reagiu.", fix: "Confira se o clique está ligado a uma função e se os erros dela aparecem. Se ela estiver esperando algo, mostre isso no botão." },
  hidden_text: { title: "Texto que não dá para ver", why: "O texto tem quase a mesma cor do que está atrás dele.", fix: "Defina as cores do texto e do fundo juntas para este estado (modo escuro, mouse em cima, foco) e olhe de novo num navegador de verdade." },
};
export const PROBE_AREAS = { checkout: "Checkout", signup: "Sign-up", login: "Login", ai: "AI", request: "App", page: "Page" } as const;
export const PROBE_AREAS_PT: Record<keyof typeof PROBE_AREAS, string> = { checkout: "Checkout", signup: "Cadastro", login: "Login", ai: "IA", request: "App", page: "Página" };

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
