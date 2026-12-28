import Link from "next/link";
import type { Metadata } from "next";
import { ServiceTabs } from "@/components/services/service-tabs";
import { getActiveServices } from "@/lib/actions/booking";
import { formatDuration, formatPrice } from "@/lib/format";
import { getLocale, getT } from "@/lib/i18n/server";
import { categoryLabelFor, serviceDescription, serviceName } from "@/lib/service-locale";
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
  const lines: { line: ServiceLine; heading: string; blurb: string }[] = [
    { line: "beauty", heading: t.servicesPage.beautyTab, blurb: t.servicesPage.beautyBlurb },
    {
      line: "tailoring",
      heading: t.servicesPage.tailoringHeading,
      blurb: t.servicesPage.tailoringBlurb,
    },
  ];

  const groupedByLine = lines
    .map(({ line, heading, blurb }) => ({
      line,
      heading,
      blurb,
      categories: Object.entries(
        services
          .filter((service) => (service.service_line ?? "beauty") === line)
          .reduce<Record<string, Service[]>>((acc, service) => {
            (acc[service.category] ??= []).push(service);
            return acc;
          }, {}),
        // Longest list first: that puts nails at the top and fills the two columns evenly.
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
                <>
                  <p className="text-muted-foreground mt-5 text-lg">{group.blurb}</p>
                  <div className="mt-6 gap-5 lg:columns-2">
                    {group.categories.map(([category, items]) => (
                      <section
                        key={category}
                        className="surface mb-5 break-inside-avoid rounded-3xl px-5 pt-6 pb-3 sm:px-8 sm:pt-7"
                      >
                        <h2 className="text-3xl">{categoryLabelFor(services, category, locale)}</h2>
                        <ul className="mt-2 divide-y">
                          {items.map((service) => (
                            <li key={service.id}>
                              <Link
                                href={`/book?service=${service.id}`}
                                className="group focus-visible:ring-ring flex items-start justify-between gap-6 rounded-lg py-3.5 outline-none focus-visible:ring-3"
                              >
                                <span>
                                  <span className="group-hover:text-highlight block text-lg font-medium transition-colors">
                                    {serviceName(service, locale)}
                                  </span>
                                  <span className="text-muted-foreground block">
                                    {serviceDescription(service, locale)}
                                  </span>
                                </span>
                                <span className="shrink-0 text-right whitespace-nowrap tabular-nums">
                                  <span className="block text-lg font-medium">
                                    {formatPrice(service.price)}
                                  </span>
                                  <span className="text-muted-foreground block">
                                    {formatDuration(service.duration_minutes)}
                                  </span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </>
              ),
            }))}
          />
        </div>
      )}
    </div>
  );
}
