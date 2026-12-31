import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buttonClasses } from "@/components/ui/Button";
import { SITE_NAME, SITE_TAGLINE, SUPPORT_EMAIL } from "@/lib/site";

const NAV = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 px-2 pt-3 sm:px-4">
      <div className="nav-pill mx-auto flex min-h-16 w-full max-w-[1216px] items-center justify-between gap-1.5 py-2 pl-3 pr-1.5 sm:gap-3 sm:pl-6 sm:pr-2">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-11 items-center rounded-full px-3 text-[14px] font-medium text-muted no-underline transition-colors hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ThemeToggle className="max-sm:hidden" />
          <Link href="/login" className="inline-flex min-h-11 items-center px-3 text-[15px] font-medium text-ink no-underline">
            Sign in
          </Link>
          <Link href="/sign-up" className={buttonClasses("primary", "md", "max-sm:px-4 max-sm:text-[14px]")}>
            Start free trial
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const link = "inline-flex min-h-11 items-center text-ink";
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="container-page flex flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-bold">{SITE_NAME}</p>
          <p className="mt-1 max-w-prose text-sm text-muted">{SITE_TAGLINE}</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {[
              ["/login", "Sign in"],
              ["/privacy", "Privacy"],
              ["/terms", "Terms"],
              ["/security", "Security"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className={link}>
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>
                Contact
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
