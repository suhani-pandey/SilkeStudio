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
      <section className="page">
        <h1 className="page-title">{t.inspiration.title}</h1>
        <p className="page-intro">{t.inspiration.body}</p>
        <div className="mt-10 sm:mt-14">
          <InspirationGallery t={t.inspiration} locale={locale} />
        </div>
      </section>

      {/* Photos of real sets, added by the owner in Admin → Designs. Hidden until there are some,
          so the page never shows an empty gallery. */}
      {designs.length > 0 && (
        <section className="surface page">
          <h2 className="mb-10 text-4xl sm:text-5xl">{t.inspiration.catalogueTitle}</h2>
          <DesignGallery designs={designs} locale={locale} t={t.designs} />
        </section>
      )}
    </div>
  );
}
