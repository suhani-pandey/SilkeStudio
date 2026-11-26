import type { Metadata } from "next";
import { bookingTerms } from "@/lib/booking-terms";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const da = (await getLocale()) === "da";
  return {
    title: da ? "Bookingbetingelser" : "Booking terms",
    description: da
      ? "Betingelser for booking, aflysning og betaling hos Silke Studio."
      : "Booking, cancellation and payment terms at Silke Studio.",
    alternates: { canonical: "/terms" },
  };
}

export default async function TermsPage() {
  const locale = await getLocale();
  const da = locale === "da";

  const sections = bookingTerms(locale);

  return (
    <article className="mx-auto max-w-2xl px-5 py-16 sm:px-6">
      <p className="eyebrow">{da ? "Juridisk" : "Legal"}</p>
      <h1 className="font-heading mt-3 text-4xl font-medium">
        {da ? "Booking­betingelser" : "Booking terms"}
      </h1>
      <div className="rule-highlight mt-6" />

      <div className="text-muted-foreground mt-10 space-y-8 leading-relaxed">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-foreground font-heading text-xl font-medium">{section.title}</h2>
            <p className="mt-2">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
