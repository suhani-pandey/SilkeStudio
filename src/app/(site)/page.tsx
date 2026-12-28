import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getActiveServices,
  getBusinessHours,
  getPublishedTestimonials,
} from "@/lib/actions/booking";
import { formatDuration, formatPrice } from "@/lib/format";
import { categoryArch, categoryBanner } from "@/lib/category-images";
import { businessInfo, mapEmbedSrc, mapLinkUrl, socialLinks } from "@/lib/business-info";
import { MapEmbed } from "@/components/site/map-embed";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { ReviewForm } from "@/components/site/review-form";
import { InspirationGallery } from "@/components/designs/inspiration-gallery";
import { ServiceRow } from "@/components/services/service-row";
import { ServiceTabs } from "@/components/services/service-tabs";
import { ANONYMOUS_AUTHOR } from "@/lib/review-limits";
import { galleryImages } from "@/lib/gallery";
import { LocalBusinessSchema } from "@/components/site/local-business-schema";
import { getLocale, getT } from "@/lib/i18n/server";
import {
  categoryLabel,
  categoryLabelFor,
  serviceDescription,
  serviceName,
} from "@/lib/service-locale";
import { getPopularServices } from "@/lib/popular-services";
import type { Service } from "@/lib/database.types";
import { cn } from "cn";
import "@/components/home/home.css";

// Title and description come from the root layout; only the canonical is the home page's own.
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The arches along the bottom of the opening screen: decoration, so they carry no alt text. */
const ARCHES = [
  "/images/designs/barely-pink.jpg",
  "/images/designs/soft-bob.jpg",
  "/images/home/hands.webp",
  "/images/home/mask.webp",
  "/images/home/sari2.webp",
];

/** Beauty first, then alterations; within each, the longest list first. */
function byCategory(services: Service[]): [string, Service[]][] {
  const groups = new Map<string, Service[]>();
  for (const service of services) {
    groups.set(service.category, [...(groups.get(service.category) ?? []), service]);
  }
  const isTailoring = (items: Service[]) => Number(items[0].service_line === "tailoring");
  return [...groups].sort(([, a], [, b]) => isTailoring(a) - isTailoring(b) || b.length - a.length);
}

/** Each section fills one screen as you scroll; the sizes are in components/home/home.css. */
export default async function HomePage() {
  const [services, hours, testimonials, t, locale] = await Promise.all([
    getActiveServices(),
    getBusinessHours(),
    getPublishedTestimonials(),
    getT(),
    getLocale(),
  ]);

  const weekFromMonday = [...hours].sort(
    (a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7),
  );
  const popular = await getPopularServices(services);
  // The review loop scrolls by exactly one set of cards, so the strip must always be at least one
  // set wider than the screen. With only a few reviews, repeat them more times to guarantee that.
  const marqueeCopies = testimonials.length < 6 ? 4 : 2;

  return (
    <div className="home">
      <LocalBusinessSchema hours={hours} services={services} />

      {/* ---------------- Opening ---------------- */}
      <section className="home-screen home-hero">
        <div className="home-hero-text">
          <p className="text-highlight text-lg font-medium">{t.hero.welcome}</p>
          <h1>{t.hero.title}</h1>
          <p className="max-w-[43rem] sm:text-lg">{t.hero.body}</p>
          <div className="flex w-full flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="h-12 flex-1 px-6 text-base sm:flex-none">
              <Link href="/book">{t.hero.bookCta}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-foreground h-12 flex-1 bg-transparent px-6 text-base sm:flex-none"
            >
              <Link href="/services">{t.hero.priceCta}</Link>
            </Button>
          </div>
          <p>
            {t.hero.call}{" "}
            <a
              href={businessInfo.phoneHref}
              className="text-highlight inline-flex min-h-11 items-center font-medium underline underline-offset-4"
            >
              {businessInfo.phone}
            </a>
          </p>
        </div>
        <div className="home-arches home-fill" aria-hidden>
          {ARCHES.map((src) => (
            <div key={src} className="home-photo">
              <Image
                src={src}
                alt=""
                fill
                preload
                sizes="(max-width: 767px) 33vw, 20vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        <ul className="home-facts">
          <li>{t.trust.one}</li>
          <li>{t.trust.two}</li>
          <li>{t.trust.three}</li>
        </ul>
      </section>

      {/* ---------------- Four to start with ----------------
          Ranked by real bookings once there are enough of them; until then a curated "signature"
          set, labelled as such, so the page never claims a popularity it can't back up. Each one
          opens the booking wizard with that service already ticked. */}
      {popular.services.length > 0 && (
        <section className="home-screen">
          <div className="home-head">
            <h2>
              {popular.basis === "bookings" ? t.popular.titleBookings : t.popular.titleCurated}
            </h2>
            <p>{t.popular.body}</p>
          </div>
          <ol className="home-picks home-fill">
            {popular.services.map((service) => {
              const photo = categoryArch(service.category);
              return (
                <li key={service.id}>
                  <Link href={`/book?service=${service.id}`} className="group">
                    <div className="home-photo">
                      <Image
                        src={photo.src}
                        alt=""
                        fill
                        sizes="(max-width: 767px) 200vw, 60vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        style={{ objectPosition: photo.focus }}
                      />
                    </div>
                    <p className="text-muted-foreground">{categoryLabel(service, locale)}</p>
                    <h3>{serviceName(service, locale)}</h3>
                    <p className="home-pick-desc">{serviceDescription(service, locale)}</p>
                    <p className="mt-1">
                      <strong className="font-semibold">{formatPrice(service.price)}</strong>{" "}
                      {formatDuration(service.duration_minutes)}
                      <span className="text-highlight ml-4 font-medium underline-offset-4 group-hover:underline">
                        {t.popular.book}
                      </span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* ---------------- All prices ---------------- */}
      {services.length > 0 && (
        <section id="prices" className="home-screen home-blush">
          <div className="home-head">
            <h2>{t.servicesPage.title}</h2>
            <p>{t.home.priceHint}</p>
          </div>
          <ServiceTabs
            className="home-prices home-fill"
            look="pills"
            inAddress={false}
            label={t.servicesPage.title}
            tabs={byCategory(services).map(([category, items]) => {
              const photo = categoryBanner(category);
              return {
                id: `home-${category.toLowerCase().replace(/[^a-z]+/g, "-")}`,
                label: categoryLabelFor(services, category, locale),
                content: (
                  <div className="home-price-panel">
                    <div className="home-photo">
                      <Image
                        src={photo.src}
                        alt=""
                        fill
                        sizes="(max-width: 767px) 1px, 40vw"
                        className="object-cover"
                        style={{ objectPosition: photo.focus }}
                      />
                    </div>
                    <div>
                      <div className="home-price-head">
                        <h3>{categoryLabelFor(services, category, locale)}</h3>
                        {items.length > 1 && (
                          <p className="text-muted-foreground whitespace-nowrap">
                            {t.categories.from}{" "}
                            {formatPrice(Math.min(...items.map((item) => item.price)))}
                          </p>
                        )}
                      </div>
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
                  </div>
                ),
              };
            })}
          />
        </section>
      )}

      {/* ---------------- Designs ---------------- */}
      <section id="looks" className="home-screen">
        <div className="home-head">
          <h2>{t.inspiration.title}</h2>
          <Link
            href="/designs"
            className="text-highlight inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            {t.home.allDesigns}
          </Link>
        </div>
        <ServiceTabs
          className="home-designs home-fill"
          inAddress={false}
          label={t.inspiration.title}
          tabs={(["nails", "hair"] as const).map((kind) => ({
            id: `home-look-${kind}`,
            label: kind === "nails" ? t.inspiration.nailsTab : t.inspiration.hairTab,
            content: <InspirationGallery kind={kind} rows t={t.inspiration} locale={locale} />,
          }))}
        />
      </section>

      {/* ---------------- Gallery ---------------- */}
      {galleryImages.length > 0 && (
        <section className="home-screen">
          <div className="home-head">
            <h2>{t.gallery.title}</h2>
            <p>
              {t.gallery.tiktokNote}{" "}
              <a
                href={socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="text-highlight inline-flex min-h-11 items-center font-medium underline underline-offset-4"
              >
                {t.gallery.tiktok}
              </a>
            </p>
          </div>
          <GalleryGrid
            images={galleryImages}
            className="home-gallery"
            t={{
              open: t.gallery.open,
              close: t.gallery.close,
              previous: t.gallery.previous,
              next: t.gallery.next,
            }}
          />
        </section>
      )}

      {/* ---------------- Reviews ----------------
          Three or more reviews drift past in a slow loop (held still on hover, on keyboard focus,
          and for anyone who prefers reduced motion); fewer sit in a grid; none yet shows an
          invitation rather than invented quotes. Visitors can write one from here; it arrives
          hidden and only appears once approved in Admin → Reviews. */}
      <section className="home-screen home-blush home-reviews">
        <h2 className="px-(--home-side)">{t.testimonials.title}</h2>

        {testimonials.length >= 3 ? (
          <div className="marquee relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <ul
              className="marquee-track flex w-max gap-5 px-5 motion-reduce:w-auto motion-reduce:flex-wrap motion-reduce:justify-center"
              style={
                {
                  "--marquee-duration": `${testimonials.length * 9}s`,
                  "--marquee-shift": `${-100 / marqueeCopies}%`,
                } as React.CSSProperties
              }
            >
              {Array.from({ length: marqueeCopies }, () => testimonials)
                .flat()
                .map((testimonial, i) => {
                  const copy = i >= testimonials.length;
                  return (
                    <li
                      key={`${testimonial.id}-${Math.floor(i / testimonials.length)}`}
                      aria-hidden={copy || undefined}
                      className={cn(
                        "w-[19rem] shrink-0 text-left sm:w-[24rem]",
                        copy && "motion-reduce:hidden",
                      )}
                    >
                      <ReviewCard
                        quote={testimonial.quote}
                        author={
                          testimonial.author_name === ANONYMOUS_AUTHOR
                            ? t.testimonials.anonymous
                            : testimonial.author_name
                        }
                        rating={testimonial.rating}
                        ratingLabel={t.testimonials.rating}
                      />
                    </li>
                  );
                })}
            </ul>
          </div>
        ) : testimonials.length > 0 ? (
          <ul className="mx-auto grid max-w-4xl gap-5 px-5 text-left sm:grid-cols-2 sm:px-6">
            {testimonials.map((testimonial) => (
              <li key={testimonial.id}>
                <div className="h-full">
                  <ReviewCard
                    quote={testimonial.quote}
                    author={
                      testimonial.author_name === ANONYMOUS_AUTHOR
                        ? t.testimonials.anonymous
                        : testimonial.author_name
                    }
                    rating={testimonial.rating}
                    ratingLabel={t.testimonials.rating}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="surface mx-auto flex max-w-xl flex-col items-center rounded-2xl border px-6 py-10 text-center sm:px-10">
            <div className="flex gap-1" aria-hidden>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="text-highlight size-5" />
              ))}
            </div>
            <h3 className="font-heading mt-5 text-2xl font-medium">{t.testimonials.emptyTitle}</h3>
            <p className="text-muted-foreground mt-3 leading-relaxed">{t.testimonials.emptyBody}</p>
            <div className="mt-7">
              <ReviewForm t={t.testimonials} />
            </div>
          </div>
        )}

        {testimonials.length > 0 && (
          <div className="flex justify-center px-(--home-side)">
            <ReviewForm t={t.testimonials} variant="outline" />
          </div>
        )}
      </section>

      {/* ---------------- Visit ---------------- */}
      <section className="home-screen justify-center">
        <div className="home-visit">
          <div>
            <h2 className="mb-5">{t.visit.title}</h2>
            <div className="mb-4 flex flex-wrap gap-x-14 gap-y-3">
              <div>
                <h3 className="text-xl">{t.visit.address}</h3>
                <p className="mt-1">
                  {businessInfo.address.line1}
                  <br />
                  {businessInfo.address.line2}
                </p>
              </div>
              <div>
                <h3 className="text-xl">{t.visit.phone}</h3>
                <a
                  href={businessInfo.phoneHref}
                  className="text-highlight inline-flex min-h-11 items-center font-medium underline underline-offset-4"
                >
                  {businessInfo.phone}
                </a>
              </div>
            </div>
            <h3 className="mb-1 text-xl">{t.visit.hours}</h3>
            <dl className="home-hours">
              {weekFromMonday.map((hour) => (
                <div key={hour.day_of_week}>
                  <dt>{t.days[hour.day_of_week]}</dt>
                  <dd>
                    {hour.is_closed || !hour.open_time || !hour.close_time
                      ? t.visit.closed
                      : `${hour.open_time.slice(0, 5)}–${hour.close_time.slice(0, 5)}`}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="home-map">
            <MapEmbed
              src={mapEmbedSrc}
              title={t.visit.mapTitle}
              address={`${businessInfo.address.line1}, ${businessInfo.address.line2}`}
              mapsUrl={mapLinkUrl}
              t={{ show: t.visit.showMap, notice: t.visit.mapNotice, open: t.visit.openMaps }}
            />
          </div>
        </div>
      </section>

      {/* ---------------- Closing ---------------- */}
      <section className="home-screen home-blush home-closing">
        <p className="text-highlight text-lg font-medium">{t.closing.script}</p>
        <h2>{t.closing.title}</h2>
        <Button asChild size="lg" className="h-12 px-8 text-base">
          <Link href="/book">{t.closing.cta}</Link>
        </Button>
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
    <figure className="surface flex h-full flex-col rounded-3xl p-6 sm:p-8">
      {rating && (
        <div className="flex gap-0.5" role="img" aria-label={`${rating} ${ratingLabel}`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              aria-hidden
              className={cn(
                "size-4",
                i < rating ? "fill-highlight text-highlight" : "text-muted-foreground/40",
              )}
            />
          ))}
        </div>
      )}
      <blockquote className="mt-4 flex-1 text-xl leading-snug font-medium">{quote}</blockquote>
      <figcaption className="text-muted-foreground mt-5">{author}</figcaption>
    </figure>
  );
}
