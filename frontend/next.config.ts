import type { NextConfig } from "next";

/*
 * Addresses of the earlier products (AI app checks and monitoring, video analysis, a Shopify scanner) go to the home page, so
 * saved links and search results don't hit a 404. None of these names can be used for a new page: browsers keep the
 * permanent redirects of the past, which is why sign-up lives at /sign-up and the new password at /update-password.
 */
const LOCALES = "pt|es|fr|de|it|hi|id|tr|ja|ko|en";
const OLD_PAGES = [
  // app checks, monitoring and fixes
  "check", "app-checker", "guides", "founding", "billing", "fix", "fixes", "monitor", "monitors", "go", "payment", "demo", "verify", "waitlist", "r",
  // earlier products
  "try", "new-analysis", "results", "dashboard", "memory", "account", "tools", "s", "partners", "appsumo", "welcome", "thank-you", "success", "notion",
  "design-system", "scanner", "shopify-ada-compliance-checker", "accessibility-statement", "analise", "planos", "experimentar", "guias", "nova-analise",
  "conta", "memoria", "obrigado", "bem-vindo",
];

async function redirects() {
  return [
    // the old domain keeps leading to the same path on the new one
    { source: "/:path*", has: [{ type: "host" as const, value: "(?:www\\.)?getpublishub\\.com" }], destination: "https://pearcrow.com/:path*", permanent: true },
    { source: `/:locale(${LOCALES})`, destination: "/", permanent: true },
    { source: `/:locale(${LOCALES})/:path*`, destination: "/:path*", permanent: true },
    { source: "/pricing", destination: "/#pricing", permanent: true },
    { source: "/termos", destination: "/terms", permanent: true },
    { source: "/privacidade", destination: "/privacy", permanent: true },
    { source: "/signup", destination: "/sign-up", permanent: false },
    { source: "/reset-password", destination: "/forgot-password", permanent: false },
    { source: "/redefinir-senha", destination: "/forgot-password", permanent: false },
    ...OLD_PAGES.map((page) => ({ source: `/${page}/:path*`, destination: "/", permanent: false })),
  ];
}

/**
 * The security headers of every page (/security explains them to the public). The CSP allows only what the browser really
 * uses: the site itself, PostHog, Supabase and vercel.live (comments on previews). 'unsafe-inline' in script-src is for the
 * inline scripts of Next.js (no nonce); 'unsafe-eval' only in dev.
 */
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
// also covers a custom Supabase domain and the local stack
const SUPABASE_ORIGIN = supabase && URL.canParse(supabase) ? ` ${new URL(supabase).origin}` : "";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://*.posthog.com https://vercel.live`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://vercel.live https://vercel.com",
  "font-src 'self' data: https://vercel.live",
  `connect-src 'self' https://*.posthog.com https://*.supabase.co${SUPABASE_ORIGIN} https://vercel.live wss://ws-us3.pusher.com`,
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
  // tabs open during a deploy: with the deploy id in the assets, Next notices the change and reloads
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID,
  redirects,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;
