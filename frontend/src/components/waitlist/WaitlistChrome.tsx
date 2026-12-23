"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buttonClasses } from "@/components/ui/Button";
import { STILLWORKS_URL } from "@/lib/founding";
import { counterpart, HTML_LANG, localeOf, localePath, type Locale } from "@/lib/i18n";
import { SITE_NAME, SUPPORT_EMAIL } from "@/lib/site";

/**
 * O cabeçalho e o rodapé do site inteiro, nos dois idiomas: o idioma vem do caminho (/pt é português).
 * Também acerta o lang do <html> nas páginas em português e oferece a versão em português
 * para quem usa o navegador em português e caiu numa página em inglês.
 */

const COPY = {
  en: {
    nav: [
      { href: "/#how-it-works", label: "How it works", cta: "nav_how" },
      { href: "/#pricing", label: "Pricing", cta: "nav_pricing" },
      { href: "/#roadmap", label: "Roadmap", cta: "nav_roadmap" },
      { href: "/#faq", label: "FAQ", cta: "nav_faq" },
    ],
    main: "Main",
    join: "Test your app free",
    joinShort: "Free check",
    logo: `${SITE_NAME} early access`,
    switchLabel: "Ver em português",
    switchShort: "PT",
    about: "Pearcrow tests apps built with AI in a real browser and shows what broke, with the evidence to fix it. Today: the Pearcrow Check, a free check of your public pages with a paid full report.",
    footer: "Footer",
    links: { check: "Pearcrow Check (free)", guides: "Guides", open: "stillworks (open source)", privacy: "Privacy", terms: "Terms", security: "Security", contact: "Contact" },
  },
  pt: {
    nav: [
      { href: "/#how-it-works", label: "Como funciona", cta: "nav_how" },
      { href: "/#pricing", label: "Preços", cta: "nav_pricing" },
      { href: "/#roadmap", label: "Roadmap", cta: "nav_roadmap" },
      { href: "/#faq", label: "Dúvidas", cta: "nav_faq" },
    ],
    main: "Principal",
    join: "Testar meu app grátis",
    joinShort: "Testar",
    logo: `${SITE_NAME}, acesso antecipado`,
    switchLabel: "View in English",
    switchShort: "EN",
    about: "A Pearcrow testa apps feitos com IA num navegador real e mostra o que quebrou, com a evidência para corrigir. Hoje: o Pearcrow Check, um teste grátis das suas páginas públicas com relatório completo pago.",
    footer: "Rodapé",
    links: { check: "Pearcrow Check (grátis)", guides: "Guias (em inglês)", open: "stillworks (open source)", privacy: "Privacidade", terms: "Termos", security: "Segurança", contact: "Contato" },
  },
} satisfies Record<Locale, unknown>;

const NAV_LINK = "inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-medium text-muted no-underline transition-colors hover:text-ink";

function useLocale(): { locale: Locale; pathname: string } {
  const pathname = usePathname() || "/";
  return { locale: localeOf(pathname).locale, pathname };
}

/** Quem usa o navegador em português e está numa página em inglês: um convite discreto para a versão em português. */
function PortugueseSuggestion({ pathname }: { pathname: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      let dismissed = false;
      try {
        dismissed = window.localStorage.getItem("pu-lang-dismissed") === "1";
      } catch {
        // sem armazenamento: só não lembra a escolha
      }
      setShow(!dismissed && (navigator.languages?.[0] ?? navigator.language ?? "").toLowerCase().startsWith("pt"));
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  if (!show) return null;
  return (
    <div lang="pt-BR" className="border-t border-line bg-accent-soft">
      <div className="container-page flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1 text-[15px]">
        <p>Prefere ler em português?</p>
        <div className="flex items-center gap-3">
          <Link href={counterpart(pathname)} data-cta="lang_suggest_pt" className="inline-flex min-h-11 items-center font-semibold">
            Ver em português
          </Link>
          <button
            type="button"
            onClick={() => {
              setShow(false);
              try {
                window.localStorage.setItem("pu-lang-dismissed", "1");
              } catch {
                // nada a lembrar
              }
            }}
            className="inline-flex min-h-11 items-center px-2 text-muted hover:text-ink"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}

export function WaitlistHeader() {
  const { locale, pathname } = useLocale();
  const t = COPY[locale];

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[locale];
  }, [locale]);

  return (
    <header className="sticky top-0 z-40 px-2 pt-3 sm:px-4">
      <div className="nav-pill mx-auto flex min-h-16 w-full max-w-[1216px] items-center justify-between gap-1.5 py-2 pl-3 pr-1.5 sm:gap-3 sm:pl-6 sm:pr-2">
        <Logo href={localePath(locale, "/")} label={t.logo} />
        <nav aria-label={t.main} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {t.nav.map((item) => (
              <li key={item.href}>
                <Link href={localePath(locale, item.href)} data-cta={item.cta} className={NAV_LINK}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link
            href={counterpart(pathname)}
            hrefLang={locale === "en" ? "pt-BR" : "en-US"}
            data-cta={locale === "en" ? "lang_pt" : "lang_en"}
            aria-label={t.switchLabel}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line text-[13px] sm:px-3 font-semibold tracking-wide text-muted no-underline hover:border-line-strong hover:text-ink"
          >
            {t.switchShort}
          </Link>
          {/* abaixo de 360 px não cabe tudo: o tema segue o do sistema */}
          <ThemeToggle className="max-[359px]:hidden" />
          {/* no celular (até 640 px) o texto longo não cabe ao lado da marca: vira a versão curta. O nome acessível contém o texto visível */}
          <Link href={localePath(locale, "/check")} data-cta="nav_check_cta" className={buttonClasses("primary", "md", "whitespace-nowrap max-sm:px-3 max-sm:text-[14px]")}>
            <span className="sm:hidden">{t.joinShort}</span>
            <span className="hidden sm:inline">{t.join}</span>
          </Link>
        </div>
      </div>
      {locale === "en" && (
        <div className="mx-auto mt-2 w-full max-w-[1216px] overflow-hidden rounded-2xl">
          <PortugueseSuggestion pathname={pathname} />
        </div>
      )}
    </header>
  );
}

export function WaitlistFooter() {
  const { locale } = useLocale();
  const t = COPY[locale];
  const link = "inline-flex min-h-11 items-center text-ink";
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="container-page flex flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-bold">{SITE_NAME}</p>
          <p className="mt-1 max-w-prose text-sm text-muted">{t.about}</p>
        </div>
        <nav aria-label={t.footer}>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            <li>
              <Link href={localePath(locale, "/check")} className={link}>
                {t.links.check}
              </Link>
            </li>
            <li>
              <Link href="/guides" className={link}>
                {t.links.guides}
              </Link>
            </li>
            <li>
              <a href={STILLWORKS_URL} className={link}>
                {t.links.open}
              </a>
            </li>
            <li>
              <Link href="/privacy" className={link}>
                {t.links.privacy}
              </Link>
            </li>
            <li>
              <Link href="/terms" className={link}>
                {t.links.terms}
              </Link>
            </li>
            <li>
              <Link href="/security" className={link}>
                {t.links.security}
              </Link>
            </li>
            <li>
              <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>
                {t.links.contact}
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-5 text-sm text-muted">
          © {new Date().getFullYear()} {SITE_NAME}.
        </p>
      </div>
    </footer>
  );
}
