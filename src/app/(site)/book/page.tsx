import type { Metadata } from "next";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { businessInfo } from "@/lib/business-info";
import { getActiveServices } from "@/lib/actions/booking";
import { createClient } from "@/lib/supabase/server";
import { getLocale, getT } from "@/lib/i18n/server";
import type { ServiceLine } from "@/lib/database.types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t.meta.bookTitle,
    description: t.meta.bookDescription,
    // Links into the wizard carry ?category=, ?service= or ?design=; they're all this one page.
    alternates: { canonical: "/book" },
  };
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; line?: string; design?: string; service?: string }>;
}) {
  const { category, line, design, service: serviceId } = await searchParams;
  // Arriving from "Book alterations" should open on that side of the menu, not on nails.
  const initialLine: ServiceLine | undefined =
    line === "tailoring" || line === "beauty" ? line : undefined;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [services, profile, t, locale] = await Promise.all([
    getActiveServices(),
    user
      ? supabase.from("profiles").select("full_name, phone, email").eq("id", user.id).single()
      : Promise.resolve({ data: null }),
    getT(),
    getLocale(),
  ]);

  // Arriving from a specific service card: open on its side and category with it already ticked.
  const initialService = serviceId ? services.find((s) => s.id === serviceId) : undefined;

  const defaultContact = profile?.data
    ? {
        fullName: profile.data.full_name ?? "",
        phone: profile.data.phone ?? "",
        email: profile.data.email ?? user?.email ?? "",
      }
    : undefined;

  return (
    <div className="page">
      <div className="page-split">
        <div className="page-aside">
          <h1 className="page-title">{t.booking.title}</h1>
          <p className="booking-intro page-intro">{t.booking.body}</p>
          <p className="booking-intro text-muted-foreground mt-4 text-lg">
            {t.hero.call}{" "}
            <a
              href={businessInfo.phoneHref}
              className="text-highlight inline-flex min-h-11 items-center font-medium whitespace-nowrap underline-offset-4 hover:underline"
            >
              {businessInfo.phone}
            </a>
          </p>
        </div>
        <BookingWizard
          services={services}
          defaultContact={defaultContact}
          t={t.booking}
          policy={t.policy}
          locale={locale}
          initialCategory={initialService?.category ?? category}
          initialLine={initialService?.service_line ?? initialLine}
          initialServiceId={initialService?.id}
          initialDesign={design}
        />
      </div>
    </div>
  );
}
