import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist_Mono, Inter, Sora } from "next/font/google";
import { AnalyticsInit } from "@/components/AnalyticsInit";
import { FeedbackWidget } from "@/components/feedback/FeedbackWidget";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
// headings and the brand name
const display = Sora({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display", display: "swap" });

const title = `${SITE_NAME}: ${SITE_TAGLINE}`;
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US", title, description: SITE_DESCRIPTION, url: SITE_URL },
  twitter: { card: "summary_large_image", title, description: SITE_DESCRIPTION },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = { themeColor: "#FDF7E6", colorScheme: "light dark" };

/** Only what every page shares. The public site and the app each bring their own header and <main id="main">. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: the <head> script sets data-theme and the "js" class before React runs
    <html lang="en-US" className={`${inter.variable} ${geistMono.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <FeedbackWidget />
        <AnalyticsInit />
      </body>
    </html>
  );
}
