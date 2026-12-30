import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  getActiveServices,
  getBusinessHours,
  getPublishedTestimonials,
} from "@/lib/actions/booking";
import { formatPrice } from "@/lib/format";
import { categoryCard } from "@/lib/category-images";
import { businessInfo, mapLinkUrl } from "@/lib/business-info";
import { groupHours } from "@/lib/group-hours";
import { ReviewForm } from "@/components/site/review-form";
import { InspirationGallery } from "@/components/designs/inspiration-gallery";
import { ServiceRow } from "@/components/services/service-row";
import { ServiceTabs } from "@/components/services/service-tabs";
import { HomeScroll } from "@/components/home/home-scroll";
import { ANONYMOUS_AUTHOR } from "@/lib/review-limits";
import { LocalBusinessSchema } from "@/components/site/local-business-schema";
import { getLocale, getT } from "@/lib/i18n/server";
import { categoryLabelFor } from "@/lib/service-locale";
import type { Service } from "@/lib/database.types";
import { cn } from "cn";
import "@/components/home/home.css";

// Title and description come from the root layout; only the canonical is the home page's own.
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Beauty first, then alterations; within each, the longest list first. */
function byCategory(services: Service[]): [string, Service[]][] {
  const groups = new Map<string, Service[]>();
  for (const service of services) {
    groups.set(service.category, [...(groups.get(service.category) ?? []), service]);
  }
  const isTailoring = (items: Service[]) => Number(items[0].service_line === "tailoring");
  return [...groups].sort(([, a], [, b]) => isTailoring(a) - isTailoring(b) || b.length - a.length);
}

/** Five sections, one screen each. Sizes: components/home/home.css. Scrolling: HomeScroll. */
export default async function HomePage() {
  const [services, hours, testimonials, t, locale] = await Promise.all([
    getActiveServices(),
    getBusinessHours(),
    getPublishedTestimonials(),
    getT(),
    getLocale(),
  ]);

  // The review loop scrolls by exactly one set of cards, so the strip must always be at least one
  // set wider than the screen. With only a few reviews, repeat them more times to guarantee that.
  const marqueeCopies = testimonials.length < 6 ? 4 : 2;
  const reviews = testimonials.map((testimonial) => ({
    ...testimonial,
    author:
      testimonial.author_name === ANONYMOUS_AUTHOR
        ? t.testimonials.anonymous
        : testimonial.author_name,
  }));

  return (
    <div className="home">
      <LocalBusinessSchema hours={hours} services={services} />
      <HomeScroll />

      {/* ---------------- Opening ---------------- */}
      <section className="home-screen home-hero">
        <div className="home-hero-photo" aria-hidden>
          <Image
            src="/images/home/red-nails.webp"
            alt=""
            fill
            preload
            sizes="(max-width: 899px) max(100vw, 80vh), 66vw"
            className="object-cover"
          />
        </div>
        <h1>
          Silke <span>Studio</span>
        </h1>
        <p>{t.home.intro}</p>
        <Button asChild size="lg" className="home-button">
          <Link href="/book">{t.hero.bookCta}</Link>
        </Button>
      </section>

      {/* ---------------- Services: a card for each kind, opening its price list ---------------- */}
      {services.length > 0 && (
        <section id="prices" className="home-screen">
          <h2 className="text-center">{t.servicesPage.title}</h2>
          <ul className="home-cards">
            {byCategory(services).map(([category, items]) => {
              const photo = categoryCard(category);
              const label = categoryLabelFor(services, category, locale);
              return (
                <li key={category}>
                  <Dialog>
                    <DialogTrigger className="home-card">
                      <span className="home-photo">
                        <Image
                          src={photo.src}
                          alt=""
                          fill
                          sizes="(max-width: 899px) 76vw, (max-width: 1199px) 40vw, 24vw"
                          className="object-cover"
                          style={{ objectPosition: photo.focus }}
                        />
                      </span>
                      <span className="home-card-name">{label}</span>
                      <span className="text-muted-foreground pb-4">
                        {items.length > 1 && `${t.categories.from} `}
                        {formatPrice(Math.min(...items.map((item) => item.price)))}
                      </span>
                    </DialogTrigger>
                    <DialogContent className="home-sheet">
                      <DialogTitle className="home-sheet-title">{label}</DialogTitle>
                      <DialogDescription className="sr-only">
                        {t.servicesPage.title}
                      </DialogDescription>
                      <ul>
                        {items.map((service) => (
                          <ServiceRow
                            key={service.id}
                            service={service}
                            locale={locale}
                            bookLabel={t.servicesPage.book}
                            brief
                          />
                        ))}
                      </ul>
                      <Button asChild size="lg" className="home-button mt-2">
                        <Link
                          href={`/book?line=${items[0].service_line}&category=${encodeURIComponent(category)}`}
                        >
                          {t.hero.bookCta}
                        </Link>
                      </Button>
                    </DialogContent>
                  </Dialog>
                </li>
              );
            })}
          </ul>
          <Button asChild size="lg" variant="outline" className="home-button self-center">
            <Link href="/services">{t.hero.priceCta}</Link>
          </Button>
        </section>
      )}

      {/* ---------------- Designs ---------------- */}
      <section id="looks" className="home-screen home-designs">
        <h2>{t.nav.designs}</h2>
        <ServiceTabs
          className="contents"
          look="line"
          inAddress={false}
          label={t.nav.designs}
          tabs={(["nails", "hair"] as const).map((kind) => ({
            id: `home-look-${kind}`,
            label: kind === "nails" ? t.inspiration.nailsTab : t.inspiration.hairTab,
            content: <InspirationGallery kind={kind} wall t={t.inspiration} locale={locale} />,
          }))}
        />
        <Link href="/designs" className="home-link home-all-designs">
          {t.home.allDesigns}
        </Link>
      </section>

      {/* ---------------- Reviews ----------------
          Three or more reviews drift past in a slow loop (held still on hover, on keyboard focus,
          and for anyone who prefers reduced motion); fewer stand still; none yet shows an
          invitation rather than invented quotes. Visitors can write one from here; it arrives
          hidden and only appears once approved in Admin → Reviews. */}
      <section className="home-screen home-reviews">
        <h2>{t.testimonials.title}</h2>
        {reviews.length >= 3 ? (
          <div className="marquee home-marquee">
            <ul
              className="marquee-track"
              style={
                {
                  "--marquee-duration": `${reviews.length * marqueeCopies * 5}s`,
                  "--marquee-shift": `${-100 / marqueeCopies}%`,
                } as React.CSSProperties
              }
            >
              {Array.from({ length: marqueeCopies }, (_, copy) =>
                reviews.map((review) => (
                  <li
                    key={`${review.id}-${copy}`}
                    aria-hidden={copy > 0 || undefined}
                    className={cn(copy > 0 && "motion-reduce:hidden")}
                  >
                    <ReviewCard {...review} ratingLabel={t.testimonials.rating} />
                  </li>
                )),
              )}
            </ul>
          </div>
        ) : reviews.length > 0 ? (
          <ul className="flex flex-wrap gap-4">
            {reviews.map((review) => (
              <li key={review.id}>
                <ReviewCard {...review} ratingLabel={t.testimonials.rating} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="max-w-xl">
            <h3 className="text-2xl">{t.testimonials.emptyTitle}</h3>
            <p className="mt-3">{t.testimonials.emptyBody}</p>
          </div>
        )}
        <div>
          <ReviewForm t={t.testimonials} variant="outline" />
        </div>
      </section>

      {/* ---------------- Visit ---------------- */}
      <section className="home-screen home-visit">
        <div className="home-photo">
          <Image
            src="/images/home/hands.webp"
            alt=""
            fill
            sizes="(max-width: 899px) 100vw, 54vw"
            className="object-cover"
            style={{ objectPosition: "50% 32%" }}
          />
        </div>
        <div className="home-visit-text">
          <h2>{t.visit.title}</h2>
          <address className="not-italic">
            {businessInfo.address.line1}
            <br />
            {businessInfo.address.line2}
          </address>
          <dl className="home-hours">
            {groupHours(hours).map(({ from, to, open }) => (
              <div key={from}>
                <dt>{from === to ? t.days[from] : `${t.days[from]}–${t.days[to]}`}</dt>
                <dd>{open ?? t.visit.closed}</dd>
              </div>
            ))}
          </dl>
          <div className="grid grid-cols-2 gap-2.5">
            <Button asChild size="lg" variant="outline" className="home-button">
              <a href={businessInfo.phoneHref}>{t.visit.call}</a>
            </Button>
            <Button asChild size="lg" variant="outline" className="home-button">
              <a href={mapLinkUrl} target="_blank" rel="noopener noreferrer">
                {t.visit.directions}
              </a>
            </Button>
          </div>
          <Button asChild size="lg" className="home-button">
            <Link href="/book">{t.hero.bookCta}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

function ReviewCard({
  quote,
  author,
  rating,
  ratingLabel,
}: {
  quote: string;
  author: string;
  rating: number | null;
  ratingLabel: string;
}) {
  return (
    <figure className="home-review">
      {rating && (
        <div className="flex gap-1" role="img" aria-label={`${rating} ${ratingLabel}`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} aria-hidden className={cn("size-4", i < rating && "fill-current")} />
          ))}
        </div>
      )}
      <blockquote>{quote}</blockquote>
      <figcaption>{author}</figcaption>
    </figure>
  );
}
