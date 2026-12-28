import Image from "next/image";
import type { Metadata } from "next";
import { ServiceRow } from "@/components/services/service-row";
import { ServiceTabs } from "@/components/services/service-tabs";
import { getActiveServices } from "@/lib/actions/booking";
import { categoryBanner } from "@/lib/category-images";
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
    <div className="page">
      <h1 className="page-title">{t.servicesPage.title}</h1>
      <p className="page-intro">{t.servicesPage.intro}</p>

      {groupedByLine.length === 0 ? (
        <p className="text-muted-foreground mt-10 text-lg">{t.servicesPage.empty}</p>
      ) : (
        <div className="mt-8">
          <ServiceTabs
            label={t.servicesPage.title}
            tabs={groupedByLine.map((group) => ({
              id: group.line,
              label: group.heading,
              content: (
                <div className="mt-2">
                  {group.line === "tailoring" && (
                    <p className="text-muted-foreground mt-5 max-w-[42em] text-lg">
                      {t.servicesPage.tailoringBlurb}
                    </p>
                  )}
                  {group.categories.map(([category, items]) => (
                    <section key={category} className="service-group">
                      <div className="bg-muted relative aspect-[3/2] overflow-hidden rounded-3xl min-[900px]:aspect-auto min-[900px]:h-full min-[900px]:max-h-[36rem] min-[900px]:min-h-80">
                        <Image
                          src={categoryBanner(category).src}
                          alt=""
                          fill
                          sizes="(max-width: 899px) 100vw, 60vw"
                          className="object-cover"
                          style={{ objectPosition: categoryBanner(category).focus }}
                        />
                      </div>
                      <div>
                        <h2 className="mb-2 text-4xl">
                          {categoryLabelFor(services, category, locale)}
                        </h2>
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
                      </div>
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
