import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getActiveServices,
  getBusinessHours,
  getPublishedTestimonials,
} from "@/lib/actions/booking";
import { formatDuration, formatPrice } from "@/lib/format";
import { categoryImage } from "@/lib/category-images";
import { businessInfo, mapEmbedSrc, mapLinkUrl, socialLinks } from "@/lib/business-info";
import { MapEmbed } from "@/components/site/map-embed";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { ReviewForm } from "@/components/site/review-form";
import { ANONYMOUS_AUTHOR } from "@/lib/review-limits";
import { Reveal } from "@/components/theme/reveal";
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
import { CountUp } from "@/components/theme/count-up";
import { Quote, Star } from "lucide-react";
import { cn } from "cn";
import type { Service } from "@/lib/database.types";

// Title and description come from the root layout; only the canonical is the home page's own.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [services, hours, testimonials, t, locale] = await Promise.all([
    getActiveServices(),
    getBusinessHours(),
    getPublishedTestimonials(),
    getT(),
    getLocale(),
  ]);

  const popular = await getPopularServices(services);
  // The review loop scrolls by exactly one set of cards, so the strip must always be at least one
  // set wider than the screen. With only a few reviews, repeat them more times to guarantee that.
  const marqueeCopies = testimonials.length < 6 ? 4 : 2;

  const byCategory = services.reduce<Record<string, Service[]>>((acc, service) => {
    (acc[service.category] ??= []).push(service);
    return acc;
  }, {});

  const categories = Object.entries(byCategory).map(([name, items]) => ({
    name,
    label: categoryLabelFor(services, name, locale),
    image: categoryImage(name),
    from: Math.min(...items.map((s) => s.price)),
    count: items.length,
  }));

  return (
    <div>
      <LocalBusinessSchema hours={hours} services={services} />

      {/* ---------------- Hero ----------------
          One frame that holds both trades at once: a painted manicure and a knitted cuff resting
          on folds of silk. Fabric fills most of the picture, so it still crops gracefully to any
          aspect ratio — a narrow phone or an ultrawide monitor — without losing the subject.
          The site header floats over this section (see .home-hero in globals.css). */}
      <section className="home-hero on-photo relative flex min-h-[100svh] items-center justify-center overflow-hidden">
        <Image
          src="/images/hero-studio.jpg"
          alt={t.hero.imageAlt}
          fill
          priority
          sizes="100vw"
          // Soft folds hide compression well, and this is the largest thing on the page.
          quality={68}
          className="hero-photo object-cover"
        />
        {/* The photograph is pale, so the type needs a real scrim behind it rather than a hint of
            one: a neutral graphite wash (dark in both themes, so the white type always reads),
            plus a deeper centre where the headline actually sits. */}
        <div className="from-ink/70 via-ink/50 to-ink/70 absolute inset-0 bg-gradient-to-b" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,20,20,0.5)_0%,rgba(20,20,20,0.15)_55%,transparent_80%)]" />

        <div className="hero-enter relative mx-auto w-full max-w-3xl px-6 py-24 text-center sm:py-28">
          <p className="font-heading text-highlight text-2xl leading-none italic sm:text-3xl">
            {t.hero.welcome}
          </p>
          <h1 className="font-heading mt-5 text-[2.6rem] leading-[1.06] font-medium tracking-tight text-balance sm:text-6xl lg:text-7xl">
            {t.hero.title}
          </h1>
          <p className="text-muted-foreground mx-auto mt-7 max-w-lg leading-relaxed sm:text-lg">
            {t.hero.body}
          </p>

          {/* Both trades get a button; beauty is the bigger share of bookings, so it takes the
              solid crimson and tailoring the outline. */}
          <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="btn-shine h-12 px-7 text-sm font-semibold">
              <Link href="/book?line=beauty">
                {t.hero.bookBeautyCta}
                <ArrowRight className="size-4 transition-transform group-hover/button:translate-x-0.5" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 border-white/60 bg-white/5 px-7 text-sm font-semibold text-white backdrop-blur-sm hover:border-white hover:bg-white/15 hover:text-white dark:border-white/60 dark:bg-white/5 dark:hover:bg-white/15"
            >
              <Link href="/book?line=tailoring">{t.hero.bookTailoringCta}</Link>
            </Button>
          </div>

          <a
            href={businessInfo.phoneHref}
            className="text-muted-foreground hover:text-foreground mt-8 inline-flex min-h-11 items-center gap-2 text-sm transition-colors"
          >
            <Phone className="size-4" />
            {t.hero.call} {businessInfo.phone}
          </a>
        </div>
      </section>

      {/* ---------------- Trust strip ---------------- */}
      <section className="surface border-b">
        <div className="mx-auto grid max-w-6xl gap-3 px-6 py-5 text-center text-sm font-medium sm:grid-cols-3 sm:gap-6">
          <p>{t.trust.one}</p>
          <p className="sm:border-x">{t.trust.two}</p>
          <p>{t.trust.three}</p>
        </div>
      </section>

      {/* ---------------- What we do ----------------
          One section rather than two: it explains that the studio does clothes as well as faces,
          and shows every category with a price, which is what the visitor actually needs. */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">{t.twoTrades.eyebrow}</p>
          <h2 className="font-heading mt-3 text-4xl font-medium sm:text-5xl">
            {t.twoTrades.title}
          </h2>
          <p className="text-muted-foreground mt-4">{t.twoTrades.body}</p>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-6 lg:grid-cols-4">
          {categories.map((category, i) => (
            <Reveal key={category.name} delay={(i % 4) * 80}>
              <Link
                href={`/book?category=${encodeURIComponent(category.name)}`}
                className="group surface card-lift focus-visible:ring-ring flex h-full flex-col overflow-hidden rounded-2xl border outline-none focus-visible:ring-3"
              >
                <div className="relative aspect-square overflow-hidden sm:aspect-[4/5]">
                  <Image
                    src={category.image}
                    alt={category.label}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex-1 px-3 py-3 sm:px-5 sm:py-4">
                  <h3 className="font-heading text-lg leading-tight font-medium sm:text-xl">
                    {category.label}
                  </h3>
                  <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
                    {category.count}{" "}
                    {category.count === 1 ? t.categories.service : t.categories.services} ·{" "}
                    {t.categories.from}{" "}
                    <span className="text-highlight font-semibold">
                      {formatPrice(category.from)}
                    </span>
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        <div className="mt-10 text-center sm:mt-12">
          <Button asChild size="lg" variant="outline" className="h-12 px-8 text-sm font-semibold">
            <Link href="/services">{t.categories.seeAll}</Link>
          </Button>
        </div>
      </section>

      {/* ---------------- Most booked ----------------
          Ranked by real bookings once there are enough of them; until then a curated "signature"
          set, labelled as such, so the page never claims a popularity it can't back up. Each card
          opens the booking wizard with that service already ticked. */}
      {popular.services.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 sm:pb-24">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="eyebrow">
                {popular.basis === "bookings"
                  ? t.popular.eyebrowBookings
                  : t.popular.eyebrowCurated}
              </p>
              <h2 className="font-heading mt-3 text-4xl font-medium sm:text-5xl">
                {popular.basis === "bookings" ? t.popular.titleBookings : t.popular.titleCurated}
              </h2>
              <div className="rule-highlight mt-6" />
            </div>
            <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
              {t.popular.body}
            </p>
          </Reveal>

          <ol className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {popular.services.map((service, i) => {
              const description = serviceDescription(service, locale);
              return (
                <li key={service.id}>
                  <Reveal delay={i * 90} className="h-full">
                    <Link
                      href={`/book?service=${service.id}`}
                      className="group surface card-lift focus-visible:ring-ring relative flex h-full flex-col overflow-hidden rounded-2xl border outline-none focus-visible:ring-3"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden">
                        <Image
                          src={categoryImage(service.category)}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
                          className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
                        />
                        <div className="from-ink/55 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
                        <span className="font-heading absolute bottom-3 left-4 text-3xl text-white/90 italic">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="text-foreground absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[0.7rem] font-semibold tracking-wide text-[#2a2a2a] uppercase backdrop-blur-sm">
                          {categoryLabel(service, locale)}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="font-heading text-xl font-medium">
                          {serviceName(service, locale)}
                        </h3>
                        {description && (
                          <p className="text-muted-foreground mt-1.5 line-clamp-2 text-sm leading-relaxed">
                            {description}
                          </p>
                        )}
                        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                          <p className="text-muted-foreground text-xs">
                            {formatDuration(service.duration_minutes)}
                            <span className="text-highlight mt-0.5 block text-lg font-semibold">
                              {formatPrice(service.price)}
                            </span>
                          </p>
                          <span className="text-highlight inline-flex items-center gap-1.5 text-sm font-semibold">
                            {t.popular.book}
                            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                          </span>
                        </div>
                      </div>
                      {/* A crimson line grows along the bottom edge on hover. */}
                      <span
                        aria-hidden
                        className="bg-highlight absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 transition-transform duration-500 ease-out group-hover:scale-x-100"
                      />
                    </Link>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* ---------------- Story ---------------- */}
      <section className="surface border-y">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:gap-14 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-20">
          <Reveal className="relative" variant="clip">
            <div className="border-highlight/40 absolute -top-5 -left-5 hidden h-full w-full rounded-2xl border sm:block" />
            <Image
              src="/images/about.jpg"
              alt={t.story.imageAlt}
              width={1400}
              height={933}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="relative aspect-[4/3] w-full rounded-2xl object-cover"
            />
          </Reveal>
          <Reveal delay={120}>
            <p className="eyebrow">{t.story.eyebrow}</p>
            <h2 className="font-heading mt-3 text-4xl font-medium sm:text-5xl">{t.story.title}</h2>
            <div className="rule-highlight mt-6" />
            <p className="text-muted-foreground mt-6 leading-relaxed">{t.story.body}</p>
            <dl className="mt-10 grid grid-cols-3 gap-6 border-t pt-8">
              {[
                { value: String(services.length), label: t.story.stat1 },
                { value: "1:1", label: t.story.stat2 },
                { value: "60s", label: t.story.stat3 },
              ].map((stat) => (
                <div key={stat.label}>
                  <dt className="text-highlight font-heading text-4xl font-medium tracking-tight">
                    <CountUp value={stat.value} />
                  </dt>
                  <dd className="text-muted-foreground mt-1 text-sm">{stat.label}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* ---------------- Gallery ---------------- */}
      {galleryImages.length > 0 && (
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{t.gallery.eyebrow}</p>
                <h2 className="font-heading mt-3 text-4xl font-medium sm:text-5xl">
                  {t.gallery.title}
                </h2>
              </div>
              <a
                href={socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="text-highlight inline-flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline"
              >
                {t.gallery.tiktok}
              </a>
            </Reveal>

            <p className="text-muted-foreground mt-4 max-w-xl text-sm leading-relaxed">
              {t.gallery.tiktokNote}
            </p>

            <GalleryGrid
              images={galleryImages}
              t={{
                open: t.gallery.open,
                close: t.gallery.close,
                previous: t.gallery.previous,
                next: t.gallery.next,
              }}
            />
          </div>
        </section>
      )}

      {/* ---------------- Reviews ----------------
          Always on the page. Three or more reviews drift past in a slow loop (held still on hover,
          on keyboard focus, and for anyone who prefers reduced motion); fewer sit in a grid; none
          yet shows an invitation rather than invented quotes. Visitors can write one from here;
          it arrives hidden and only appears once approved in Admin → Reviews. */}
      <section className="surface border-y py-16 sm:py-24">
        <Reveal className="mx-auto max-w-6xl px-5 text-center sm:px-6">
          <p className="eyebrow">{t.testimonials.eyebrow}</p>
          <h2 className="font-heading mt-3 text-4xl font-medium sm:text-5xl">
            {t.testimonials.title}
          </h2>
          <div className="rule-highlight mx-auto mt-6 origin-center" />
        </Reveal>

        {testimonials.length >= 3 ? (
          <div className="marquee relative mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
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
                        "w-[19rem] shrink-0 sm:w-[23rem]",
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
          <ul className="mx-auto mt-12 grid max-w-4xl gap-5 px-5 sm:grid-cols-2 sm:px-6">
            {testimonials.map((testimonial, i) => (
              <li key={testimonial.id}>
                <Reveal delay={i * 90} className="h-full">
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
                </Reveal>
              </li>
            ))}
          </ul>
        ) : (
          <Reveal
            delay={120}
            className="bg-background mx-auto mt-12 flex max-w-xl flex-col items-center rounded-2xl border px-6 py-10 text-center sm:px-10"
          >
            <div className="flex gap-1" aria-hidden>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="text-highlight size-5" />
              ))}
            </div>
            <h3 className="font-heading mt-5 text-2xl font-medium">{t.testimonials.emptyTitle}</h3>
            <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
              {t.testimonials.emptyBody}
            </p>
            <div className="mt-7">
              <ReviewForm t={t.testimonials} />
            </div>
          </Reveal>
        )}

        {testimonials.length > 0 && (
          <div className="mt-10 flex justify-center px-5">
            <ReviewForm t={t.testimonials} variant="outline" />
          </div>
        )}
      </section>

      {/* ---------------- Visit ---------------- */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
        <div className="grid gap-10 sm:gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <p className="eyebrow">{t.visit.eyebrow}</p>
            <h2 className="font-heading mt-3 text-4xl font-medium sm:text-5xl">{t.visit.title}</h2>
            <div className="rule-highlight mt-6" />

            <div className="mt-10 space-y-8">
              <div className="flex gap-4">
                <MapPin className="text-highlight mt-1 size-5 shrink-0" />
                <div>
                  <p className="font-medium">{t.visit.address}</p>
                  <p className="text-muted-foreground mt-1">
                    {businessInfo.address.line1}
                    <br />
                    {businessInfo.address.line2}
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <Phone className="text-highlight mt-1 size-5 shrink-0" />
                <div>
                  <p className="font-medium">{t.visit.phone}</p>
                  <a
                    href={businessInfo.phoneHref}
                    className="text-muted-foreground hover:text-highlight mt-1 inline-flex min-h-11 items-center"
                  >
                    {businessInfo.phone}
                  </a>
                </div>
              </div>

              <div className="flex gap-4">
                <Clock className="text-highlight mt-1 size-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t.visit.hours}</p>
                  <dl className="text-muted-foreground mt-2 space-y-1 text-sm">
                    {hours.map((hour) => (
                      <div
                        key={hour.day_of_week}
                        className="flex justify-between gap-6 sm:max-w-xs"
                      >
                        <dt>{t.days[hour.day_of_week]}</dt>
                        <dd>
                          {hour.is_closed || !hour.open_time || !hour.close_time
                            ? t.visit.closed
                            : `${hour.open_time.slice(0, 5)} – ${hour.close_time.slice(0, 5)}`}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal className="min-h-[380px]" delay={120}>
            <MapEmbed
              src={mapEmbedSrc}
              title={t.visit.mapTitle}
              address={`${businessInfo.address.line1}, ${businessInfo.address.line2}`}
              mapsUrl={mapLinkUrl}
              t={{ show: t.visit.showMap, notice: t.visit.mapNotice, open: t.visit.openMaps }}
            />
          </Reveal>
        </div>
      </section>

      {/* ---------------- Closing CTA ---------------- */}
      <section className="relative">
        <Image
          src="/images/svc-face.jpg"
          alt=""
          aria-hidden
          width={1200}
          height={800}
          sizes="100vw"
          className="h-80 w-full object-cover"
        />
        <div className="surface bg-card/88 absolute inset-0 flex flex-col items-center justify-center px-6 text-center backdrop-blur-[2px]">
          <p className="font-heading text-highlight text-2xl italic">{t.closing.script}</p>
          <h2 className="font-heading mt-2 max-w-2xl text-4xl font-medium sm:text-5xl">
            {t.closing.title}
          </h2>
          <Button asChild size="lg" className="btn-shine mt-8 h-12 px-9 text-sm font-semibold">
            <Link href="/book">
              {t.closing.cta}
              <ArrowRight className="size-4" />
            </Link>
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
    <figure className="bg-background flex h-full flex-col rounded-2xl border p-6 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <Quote className="text-highlight size-7" aria-hidden />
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
      </div>
      <blockquote className="font-heading mt-4 flex-1 text-lg leading-relaxed">{quote}</blockquote>
      <figcaption className="text-muted-foreground mt-5 text-sm font-semibold">
        — {author}
      </figcaption>
    </figure>
  );
}
