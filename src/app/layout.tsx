import type { Metadata } from "next";
import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { MineralStrip } from "@/components/ui/site-mineral-strip";
import { AppChrome } from "@/components/layout/AppChrome";
import { ThemeProvider } from "@/components/brand/ThemeProvider";
import { PersonPreferencesSync } from "@/components/profile/PersonPreferencesSync";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { PWAInstallPrompt } from "@/components/weather/PWAInstallPrompt";
import { ServiceWorkerUpdater } from "@/components/pwa/ServiceWorkerUpdater";
import { WebVitals } from "@/components/analytics/WebVitals";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { Noto_Sans, Noto_Serif, JetBrains_Mono } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import { siteJsonLd } from "@/lib/site-json-ld";
import { JsonLd } from "@/components/layout/JsonLd";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { getLanguage, getTranslate } from "@/lib/language-server";
import { languageTag } from "@/lib/language";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";

// Brand typography, self-hosted through next/font (served from /_next/static,
// no request to Google at runtime). Never put a fonts.googleapis.com
// <link rel="stylesheet"> in <head>: Cloudflare Fonts rewrites it into an
// inline <style> before the HTML reaches the browser, the <head> React
// hydrates then no longer matches the server's, and every page throws
// React error #418 and re-renders from scratch on the client (the
// v0.10.0 "black screen"). layout-fonts.test.ts guards this.
const notoSans = Noto_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-noto-sans",
});
// Normal style only: the app's italic text is Noto Sans (the footer motto),
// so a Noto Serif italic file would be a preload nobody uses.
const notoSerif = Noto_Serif({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-noto-serif",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "mukoko weather — Global Weather Intelligence",
    template: "%s | mukoko weather",
  },
  description:
    "Global weather intelligence. Accurate forecasts, frost alerts, and actionable insights for farming, mining, travel, and daily life across 265+ locations worldwide.",
  keywords: [
    "global weather",
    "weather forecast",
    "weather intelligence",
    "AI weather",
    "farming weather",
    "frost alerts",
    "weather Africa",
    "Zimbabwe weather",
    "Harare weather",
    "frost alert Zimbabwe",
    "weather Asia",
    "weather developing world",
    "mukoko",
    "mukoko weather",
    "Nyuchi Africa",
  ],
  authors: [{ name: "Nyuchi Web Services", url: "https://www.nyuchi.com" }],
  creator: "Mukoko Africa",
  publisher: "Nyuchi Africa (PVT) Ltd",
  alternates: {
    languages: {
      en: SITE_URL,
      "x-default": SITE_URL,
    },
  },
  openGraph: {
    title: "mukoko weather — Global Weather Intelligence",
    description:
      "Global weather intelligence. Accurate forecasts, frost alerts, and actionable insights for farming, mining, travel, and daily life across 265+ locations worldwide.",
    type: "website",
    locale: "en",
    url: SITE_URL,
    siteName: "mukoko weather",
    images: [
      {
        url: `${SITE_URL}/api/og?${new URLSearchParams({ title: "mukoko weather", subtitle: "Global Weather Intelligence", template: "home" })}`,
        width: 1200,
        height: 630,
        alt: "mukoko weather — Global Weather Intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "mukoko weather — Global Weather Intelligence",
    description:
      "Global weather intelligence. Forecasts for farming, mining, travel, and daily life across 265+ locations worldwide.",
    creator: "@mukokoafrica",
    site: "@mukokoafrica",
    images: [
      `${SITE_URL}/api/og?${new URLSearchParams({ title: "mukoko weather", subtitle: "Global Weather Intelligence", template: "home" })}`,
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "weather",
  verification: {},
  // Favicons: the single Mukoko icon set, copied byte for byte from
  // mukoko-news/public. mukoko-news is the source of truth. Change it there
  // first, then copy it here (src/app/favicon-parity.test.ts checks the hashes).
  // Do not add app-dir icon files (src/app/icon.*, apple-icon.*) because they
  // would compete with this set.
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [language, tr] = await Promise.all([getLanguage(), getTranslate()]);
  // Hydrate AuthKitProvider with the server-resolved session so client
  // components (Header's account icon, etc.) render with the right state on
  // first paint instead of fetching it. `accessToken` is stripped — the
  // client never needs it; server reads via withAuth() are always fresh.
  // Wrapped in try/catch: AuthKit throws when its env vars are missing,
  // and we don't want that to break the entire layout in dev.
  let initialAuth: Parameters<typeof AuthKitProvider>[0]["initialAuth"];
  try {
    const auth = await withAuth();
    // Strip accessToken — the client doesn't need it and we don't want it in
    // the HTML payload. The `as unknown as` shuffle is intentional: AuthKit's
    // union type (UserInfo | NoUserInfo) doesn't satisfy Record<string, unknown>
    // structurally even though it always is one at runtime.
    const { accessToken: _accessToken, ...rest } = auth as unknown as {
      accessToken?: string;
    } & Record<string, unknown>;
    void _accessToken;
    initialAuth = rest as typeof initialAuth;
  } catch {
    initialAuth = undefined;
  }
  return (
    <html
      lang={languageTag(language)}
      dir="ltr"
      data-brand="mukoko-weather"
      className={`${notoSans.variable} ${notoSerif.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Settle the theme before first paint (THEME_INIT_SCRIPT, src/lib/theme.ts):
            this device's recorded choice, else the system's, so a person who chose
            dark on a light phone never sees the pale page flip. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <meta name="color-scheme" content="light dark" />
        <meta
          name="theme-color"
          content="#0047AB"
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content="#0E0D0C"
          media="(prefers-color-scheme: dark)"
        />
        {/* Mobile-first: optimised for Android & Huawei devices */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
        <link rel="manifest" href="/manifest.json" />
        {/* Favicons come from `metadata.icons` above, which is the mukoko-news set. */}
        <JsonLd data={siteJsonLd(isFeatureEnabled("shamwari_chat"))} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <GoogleAnalytics />
        <WebVitals />
        {/* Skip navigation link for keyboard/screen reader users — WCAG 2.4.1 */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[var(--radius-button)] focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:shadow-lg focus:outline-none"
        >
          {tr("Skip to main content")}
        </a>
        <LanguageProvider language={language}>
          <AuthKitProvider initialAuth={initialAuth}>
            <ThemeProvider>
              <PersonPreferencesSync />
              <MineralStrip />
              <div className="overflow-x-clip pl-1.5">
                <AppChrome>{children}</AppChrome>
              </div>
              <PWAInstallPrompt />
            </ThemeProvider>
          </AuthKitProvider>
          <ServiceWorkerUpdater />
        </LanguageProvider>
      </body>
    </html>
  );
}
