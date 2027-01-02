import type { NextConfig } from "next";

/*
 * O site é a Pearcrow de verificação de aplicações feitas com IA. Os endereços dos produtos
 * anteriores levam para a home, para links salvos e o Google não caírem num 404:
 * - a análise de vídeo (em 11 idiomas; o código antigo foi removido e fica só no histórico do git);
 * - as landings do scanner de acessibilidade para lojas Shopify, descontinuado.
 * Os relatórios do scanner (/scan/...) e a página de sucesso da reserva dele (/reserve/success)
 * NÃO redirecionam: não existe substituto, então respondem 404.
 */
// o português voltou em /pt (a home, o teste grátis e o Founding Customers): fica fora desta lista e tem regra própria abaixo
const LOCALES = "es|fr|de|it|hi|id|tr|ja|ko|en";
const OLD_ROUTES = [
  "/try",
  "/new-analysis",
  "/results/:path*",
  "/dashboard",
  "/memory",
  "/account",
  "/tools/:path*",
  "/tools",
  "/s/:path*",
  "/partners",
  "/appsumo",
  "/welcome",
  "/thank-you",
  "/success",
  "/notion/:path*",
  "/signup",
  "/reset-password",
  "/design-system",
  // as landings do scanner de acessibilidade para lojas Shopify (descontinuado)
  "/scanner",
  "/shopify-ada-compliance-checker",
  "/accessibility-statement",
  // os endereços em português de antes da troca para o inglês
  "/planos",
  "/experimentar",
  "/guias",
  "/nova-analise",
  "/conta",
  "/memoria",
  "/obrigado",
  "/bem-vindo",
  "/redefinir-senha",
  "/termos",
  "/privacidade",
  "/analise/:path*",
];

async function redirects() {
  return [
    // o domínio antigo (getpublishub.com, com e sem www) leva para o novo, com o mesmo caminho: links salvos e o Google seguem
    { source: "/:path*", has: [{ type: "host" as const, value: "(?:www\\.)?getpublishub\\.com" }], destination: "https://pearcrow.com/:path*", permanent: true },
    // /es/terms → /terms: esses idiomas não existem mais
    { source: `/:locale(${LOCALES})`, destination: "/", permanent: true },
    { source: `/:locale(${LOCALES})/:path*`, destination: "/:path*", permanent: true },
    // /pt, /pt/check (e os relatórios em /pt/check/...), /pt/cloud, /pt/founding, /pt/billing, /pt/security e /pt/go/... (anúncios) existem;
    // os outros endereços antigos em /pt vão para a versão sem /pt
    { source: "/pt/:path((?!check(?:/|$)|cloud(?:/|$)|founding$|billing$|security$|go/).+)", destination: "/:path", permanent: true },
    { source: "/pricing", destination: "/#pricing", permanent: true },
    // a lista de espera morou em /verify antes de virar a home (temporário: o endereço pode voltar a ser usado)
    { source: "/verify", destination: "/", permanent: false },
    { source: "/termos", destination: "/terms", permanent: true },
    { source: "/privacidade", destination: "/privacy", permanent: true },
    ...OLD_ROUTES.filter((source) => source !== "/termos" && source !== "/privacidade").map((source) => ({ source, destination: "/", permanent: true })),
  ];
}

/**
 * Os cabeçalhos de segurança de todas as páginas (/security explica para o público).
 * A CSP só libera o que o navegador de fato usa: o próprio site, o PostHog (analytics), o Supabase (só o /admin)
 * e o vercel.live (barra de comentários dos previews). As capturas de tela dos relatórios são data: URLs.
 * 'unsafe-inline' em script-src é por causa dos scripts inline do Next.js (sem nonce); 'unsafe-eval' só no dev.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://*.posthog.com https://vercel.live`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.githubusercontent.com https://vercel.live https://vercel.com",
  "font-src 'self' data: https://vercel.live",
  "connect-src 'self' https://*.posthog.com https://*.supabase.co wss://*.supabase.co https://vercel.live wss://ws-us3.pusher.com",
  "frame-src https://vercel.live",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Abas abertas durante um deploy: com o id do deploy nos assets, o Next percebe a troca e recarrega.
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID,
  // O Chromium do teste grátis (binários comprimidos) precisa ir junto em toda função que roda um teste:
  // o /check, o "testar de novo" e a execução do monitor diário.
  outputFileTracingIncludes: {
    "/api/check": ["./node_modules/@sparticuz/chromium/bin/**/*"],
    "/api/check/\\[id\\]/recheck": ["./node_modules/@sparticuz/chromium/bin/**/*"],
    "/api/monitors/run": ["./node_modules/@sparticuz/chromium/bin/**/*"],
    "/api/signup-test": ["./node_modules/@sparticuz/chromium/bin/**/*"],
  },
  redirects,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
      {
        // o script do Pearcrow Cloud, carregado pelos sites dos assinantes: uma correção chega a todos em até uma hora
        source: "/cloud.js",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
};

export default nextConfig;
