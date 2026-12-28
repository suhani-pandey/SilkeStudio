import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { Wordmark } from "@/components/site/wordmark";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/site/social-icons";
import { businessInfo, socialLinks } from "@/lib/business-info";
import { getT } from "@/lib/i18n/server";

export async function SiteFooter() {
  const t = await getT();

  return (
    <footer className="border-t pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/" aria-label="Silke Studio home" className="inline-block">
              <Wordmark className="min-h-11" />
            </Link>
            <p className="text-muted-foreground mt-2 max-w-sm leading-relaxed">
              {t.footer.tagline}
            </p>
            <div className="mt-3 flex items-center gap-4">
              <a
                href={socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Silke Studio on TikTok"
                className="text-muted-foreground hover:text-highlight -m-3 p-3 transition-colors"
              >
                <TikTokIcon className="size-5" />
              </a>
              <a
                href={socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Silke Studio on Instagram"
                className="text-muted-foreground hover:text-highlight -m-3 p-3 transition-colors"
              >
                <InstagramIcon className="size-5" />
              </a>
              {socialLinks.facebook && (
                <a
                  href={socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Silke Studio on Facebook"
                  className="text-muted-foreground hover:text-highlight -m-3 p-3 transition-colors"
                >
                  <FacebookIcon className="size-5" />
                </a>
              )}
            </div>
          </div>

          <div>
            <p className="eyebrow">{t.footer.explore}</p>
            <nav className="mt-1 flex flex-col">
              <Link
                href="/services"
                className="text-muted-foreground hover:text-highlight flex min-h-11 items-center"
              >
                {t.footer.servicesLink}
              </Link>
              <Link
                href="/book"
                className="text-muted-foreground hover:text-highlight flex min-h-11 items-center"
              >
                {t.footer.bookLink}
              </Link>
              <Link
                href="/my-appointments"
                className="text-muted-foreground hover:text-highlight flex min-h-11 items-center"
              >
                {t.footer.myAppointmentsLink}
              </Link>
              <Link
                href="/booking"
                className="text-muted-foreground hover:text-highlight flex min-h-11 items-center"
              >
                {t.footer.findBooking}
              </Link>
            </nav>
          </div>

          <div>
            <p className="eyebrow">{t.footer.visit}</p>
            <div className="text-muted-foreground mt-3 space-y-1">
              <p className="flex items-start gap-2">
                <MapPin className="text-highlight mt-0.5 size-4 shrink-0" />
                <span>
                  {businessInfo.address.line1}
                  <br />
                  {businessInfo.address.line2}
                </span>
              </p>
              <a
                href={businessInfo.phoneHref}
                className="hover:text-highlight flex min-h-11 items-center gap-2"
              >
                <Phone className="text-highlight size-4 shrink-0" />
                {businessInfo.phone}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 border-t pt-2">
          <nav className="flex flex-wrap items-center gap-x-6 text-sm md:order-last">
            <Link
              href="/privacy"
              className="text-muted-foreground hover:text-highlight flex min-h-11 items-center"
            >
              {t.footer.privacy}
            </Link>
            <Link
              href="/terms"
              className="text-muted-foreground hover:text-highlight flex min-h-11 items-center"
            >
              {t.footer.terms}
            </Link>
          </nav>
          <p className="text-muted-foreground text-sm">
            © {new Date().getFullYear()} {businessInfo.name}. {t.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
