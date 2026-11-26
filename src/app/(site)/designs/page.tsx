import type { Metadata } from "next";
import { getNailDesigns } from "@/lib/actions/booking";
import { getLocale, getT } from "@/lib/i18n/server";
import { DesignGallery } from "@/components/designs/design-gallery";
import { InspirationGallery } from "@/components/designs/inspiration-gallery";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t.meta.designsTitle,
    description: t.meta.designsDescription,
    alternates: { canonical: "/designs" },
  };
}

export default async function DesignsPage() {
  const [designs, t, locale] = await Promise.all([getNailDesigns(), getT(), getLocale()]);

  return (
    <div>
      <section className="bg-secondary/60 px-5 py-14 text-center sm:px-6 sm:py-20">
        <p className="eyebrow">{t.inspiration.eyebrow}</p>
        <h1 className="font-heading mx-auto mt-3 max-w-2xl text-4xl font-medium text-balance sm:text-6xl">
          {t.inspiration.title}
        </h1>
        <div className="rule-highlight mx-auto mt-6 origin-center" />
        <p className="text-muted-foreground mx-auto mt-6 max-w-xl">{t.inspiration.body}</p>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16">
        <InspirationGallery t={t.inspiration} locale={locale} />
      </section>

      {/* Photos of real sets, added by the owner in Admin → Designs. Hidden until there are some,
          so the page never shows an empty gallery. */}
      {designs.length > 0 && (
        <section className="surface border-t">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6 sm:py-20">
            <p className="eyebrow">{t.inspiration.catalogueEyebrow}</p>
            <h2 className="font-heading mt-3 text-3xl font-medium sm:text-4xl">
              {t.inspiration.catalogueTitle}
            </h2>
            <div className="rule-highlight mt-6 mb-10" />
            <DesignGallery designs={designs} locale={locale} t={t.designs} />
          </div>
        </section>
      )}
    </div>
  );
}
