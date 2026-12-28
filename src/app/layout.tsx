import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Manrope, Playfair_Display } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { RegisterServiceWorker } from "@/components/register-service-worker";
import { siteUrl } from "@/lib/business-info";
import { getLocale, getT } from "@/lib/i18n/server";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

// Playfair for headlines, where its high contrast reads as editorial; Manrope for everything
// else, because its open shapes stay clear at price-list and form-label sizes. Both are variable
// fonts, so every weight comes from one file each. latin-ext covers æ, ø and å.
// Customer pages use their own pair (see (site)/layout.tsx), so these aren't preloaded for them.
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  preload: false,
});
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

/**
 * Built per request rather than declared statically, so the title, description and share card
 * follow the visitor's language toggle instead of always announcing the site in English.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getT();

  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: t.meta.homeTitle,
      template: "%s · Silke Studio",
    },
    description: t.meta.homeDescription,
    keywords: [
      "beauty salon Høje Taastrup",
      "negle Høje Taastrup",
      "trådning",
      "ansigtsbehandling",
      "manicure",
      "pedicure",
      "skrædder Høje Taastrup",
      "systue Høje Taastrup",
      "oplægning af bukser",
      "clothing alterations Høje Taastrup",
      "sari blouse fitting",
    ],
    // No canonical or share URL here: every page would inherit them and tell search engines and
    // social sites that it's a copy of the home page. Each page declares its own canonical.
    openGraph: {
      type: "website",
      siteName: "Silke Studio",
      locale: locale === "da" ? "da_DK" : "en_DK",
      alternateLocale: locale === "da" ? "en_DK" : "da_DK",
      title: t.meta.homeShortTitle,
      description: t.meta.homeDescription,
    },
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, statusBarStyle: "default", title: "Silke Studio" },
    icons: {
      icon: "/images/icon-192.png",
      apple: "/images/apple-touch-icon.png",
    },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Screen readers pick pronunciation from this, and search engines use it to serve the right
  // language — so it has to follow the visitor's toggle rather than stay pinned to English.
  const locale = await getLocale();
  // The proxy issues a nonce per request; the theme script needs it to get past the CSP.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    // The theme script adds `dark` to <html> before React hydrates, hence the warning suppression.
    <html
      lang={locale}
      className={`${playfair.variable} ${manrope.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster richColors position="top-center" />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
