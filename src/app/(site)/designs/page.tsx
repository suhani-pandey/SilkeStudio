import type { Metadata } from "next";
import { getNailDesigns } from "@/lib/actions/booking";
import { getLocale, getT } from "@/lib/i18n/server";
import { DesignGallery } from "@/components/designs/design-gallery";
import { InspirationGallery } from "@/components/designs/inspiration-gallery";
import { LineIcon } from "@/components/services/line-icon";
import { ServiceTabs } from "@/components/services/service-tabs";
import { HAIR_PHOTOS } from "@/lib/design-inspiration";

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
      <section className="page designs-page">
        <h1 className="page-title">{t.inspiration.title}</h1>
        <div className="page-tabs">
          <ServiceTabs
            label={t.inspiration.title}
            tabs={[
              {
                id: "nails",
                label: t.inspiration.nailsTab,
                icon: <LineIcon line="beauty" />,
                content: (
                  <>
                    <p className="page-intro mb-8">{t.inspiration.body}</p>
                    <InspirationGallery kind="nails" t={t.inspiration} locale={locale} />
                  </>
                ),
              },
              {
                id: "hair",
                label: t.inspiration.hairTab,
                icon: <LineIcon line="hair" />,
                anchors: HAIR_PHOTOS.map((photo) => photo.id),
                content: (
                  <>
                    <p className="page-intro mb-8">{t.inspiration.hairBody}</p>
                    <InspirationGallery kind="hair" t={t.inspiration} locale={locale} />
                  </>
                ),
              },
            ]}
          />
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
