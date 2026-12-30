import type { Metadata } from "next";
import { CategoryStrip } from "@/components/services/category-strip";
import { ServiceRow } from "@/components/services/service-row";
import { ServiceTabs } from "@/components/services/service-tabs";
import { getActiveServices } from "@/lib/actions/booking";
import { getLocale, getT } from "@/lib/i18n/server";
import { categoryLabelFor } from "@/lib/service-locale";
import type { Service, ServiceLine } from "@/lib/database.types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t.meta.servicesTitle,
    description: t.meta.servicesDescription,
    alternates: { canonical: "/services" },
  };
}

/** The part after # that jumps to a category, as in /services#sari-occasion. */
const anchor = (category: string) =>
  category
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

export default async function ServicesPage() {
  const [services, t, locale] = await Promise.all([getActiveServices(), getT(), getLocale()]);

  // Beauty first, then alterations. Grouping by business line before category keeps a customer
  // looking for a hem from scrolling past six kinds of manicure.
  const lines: { line: ServiceLine; heading: string }[] = [
    { line: "beauty", heading: t.servicesPage.beautyTab },
    { line: "tailoring", heading: t.servicesPage.tailoringHeading },
  ];

  const groupedByLine = lines
    .map(({ line, heading }) => ({
      line,
      heading,
      categories: Object.entries(
        services
          .filter((service) => (service.service_line ?? "beauty") === line)
          .reduce<Record<string, Service[]>>((acc, service) => {
            (acc[service.category] ??= []).push(service);
            return acc;
          }, {}),
        // Longest list first, which puts nails at the top.
      ).sort(([, a], [, b]) => b.length - a.length),
    }))
    .filter((group) => group.categories.length > 0);

  return (
    <div className="page services-page">
      <h1 className="page-title">{t.servicesPage.title}</h1>
      <p className="page-intro">{t.servicesPage.intro}</p>

      {groupedByLine.length === 0 ? (
        <p className="text-muted-foreground mt-10 text-lg">{t.servicesPage.empty}</p>
      ) : (
        <div className="page-tabs">
          <ServiceTabs
            label={t.servicesPage.title}
            tabs={groupedByLine.map((group) => ({
              id: group.line,
              label: group.heading,
              anchors: group.categories.map(([category]) => anchor(category)),
              content: (
                <div>
                  {group.categories.length > 1 && (
                    <CategoryStrip
                      label={group.heading}
                      items={group.categories.map(([category]) => ({
                        id: anchor(category),
                        label: categoryLabelFor(services, category, locale),
                      }))}
                    />
                  )}
                  {group.line === "tailoring" && (
                    <p className="page-note text-muted-foreground mt-5 max-w-[42em] text-lg">
                      {t.servicesPage.tailoringBlurb}
                    </p>
                  )}
                  {group.categories.map(([category, items]) => (
                    <section key={category} id={anchor(category)} className="service-group">
                      <h2>{categoryLabelFor(services, category, locale)}</h2>
                      <ul>
                        {items.map((service) => (
                          <ServiceRow
                            key={service.id}
                            service={service}
                            locale={locale}
                            bookLabel={t.servicesPage.book}
                          />
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              ),
            }))}
          />
        </div>
      )}
    </div>
  );
}
