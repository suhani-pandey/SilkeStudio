import type { Viewport } from "next";
import { Figtree, Josefin_Sans } from "next/font/google";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { BottomNav } from "@/components/site/bottom-nav";
import { InstallPrompt } from "@/components/site/install-prompt";
import { AskStudio } from "@/components/assistant/ask-studio";
import { isAssistantConfigured } from "@/lib/assistant/config";
import { getT } from "@/lib/i18n/server";
import "@/components/site/site-theme.css";

// Loaded here rather than in the root layout, so only customer pages download them.
const display = Josefin_Sans({ subsets: ["latin", "latin-ext"] });
const text = Figtree({ subsets: ["latin", "latin-ext"] });

// Same as --background in site-theme.css, so a phone's status bar blends into the page.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f4f2" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1715" },
  ],
};

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();

  return (
    <>
      {/* On :root so everything outside <main>, dialogs included, can use them. */}
      <style>{`:root{--font-display:${display.style.fontFamily};--font-text:${text.style.fontFamily}}`}</style>
      <SiteHeader />
      <main className="site flex-1">{children}</main>
      <SiteFooter />
      <BottomNav t={t.nav} />
      <InstallPrompt />
      {isAssistantConfigured() && <AskStudio t={t.assistant} />}
    </>
  );
}
