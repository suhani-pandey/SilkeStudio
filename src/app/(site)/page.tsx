import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Quote, Star } from "lucide-react";
import { cn } from "cn";
import { Sewn } from "@/components/home/sewn";
import { Story } from "@/components/home/story";
import { TurningObject } from "@/components/home/turning-object";
import { LocalBusinessSchema } from "@/components/site/local-business-schema";
import { MapEmbed } from "@/components/site/map-embed";
import { ReviewForm } from "@/components/site/review-form";
import { Reveal } from "@/components/theme/reveal";
import {
  getActiveServices,
  getBusinessHours,
  getPublishedTestimonials,
} from "@/lib/actions/booking";
import { businessInfo, mapEmbedSrc, mapLinkUrl } from "@/lib/business-info";
import type { Service } from "@/lib/database.types";
import { INSPIRATION_PHOTOS } from "@/lib/design-inspiration";
import { formatPrice } from "@/lib/format";
import { getLocale, getT } from "@/lib/i18n/server";
import { ANONYMOUS_AUTHOR } from "@/lib/review-limits";
import { serviceName } from "@/lib/service-locale";
import "@/components/home/home.css";

// Title and description come from the root layout; only the canonical is the home page's own.
export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * The thread goes from picture to picture (see Sewn). On a phone, where the text stands under the
 * picture, it runs down beside the text: on the right, then on the left, and so on.
 */
const BESIDE = ["1.028 0.15, 1.028 0.6, 1.028 0.95", "-0.028 0.15, -0.028 0.6, -0.028 0.95"];

/** Nail photos from the designs page, by their id there. */
const NAIL_LOOKS = ["classic-red", "micro-french", "pearl-gold", "navy-gold"];
const SERVICES_SHOWN = 4;

/** A few services to start from: the first of every category, then the next ones on the menu. */
function startingPoints(services: Service[]): Service[] {
  const firsts = services.filter(
    (service, i) => services.findIndex((s) => s.category === service.category) === i,
  );
  const rest = services.filter((service) => !firsts.includes(service));
  return [...firsts, ...rest].slice(0, SERVICES_SHOWN);
}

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

  // Stored Sunday first; the week starts on Monday here.
  const week = [...hours].sort((a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7));

  // Each service opens the booking wizard on its part of the menu. A kind of work that has been
  // switched off in the admin leaves the page. The photos are stock, apart from the threading one.
  const inCategories = (...names: string[]) => services.filter((s) => names.includes(s.category));
  const cards = [
    {
      folder: "nails",
      title: t.home.nails,
      href: "/book?category=Nails",
      services: inCategories("Nails"),
      cover: { src: "/images/designs/classic-red.jpg", focus: "50% 35%" },
      photos: NAIL_LOOKS.flatMap((id) => INSPIRATION_PHOTOS.find((photo) => photo.id === id) ?? []),
      more: { href: "/designs", label: t.home.seeDesigns },
    },
    {
      folder: "skin",
      title: t.home.skin,
      href: "/book?category=Face",
      services: inCategories("Face", "Body"),
      cover: { src: "/images/svc-face.jpg" },
      photos: [
        { src: "/images/gallery/threading-brows.jpg" },
        { src: "/images/svc-face.jpg", focus: "50% 70%" },
        { src: "/images/gallery-4.jpg" },
      ],
      more: { href: "/services", label: t.home.seeServices },
    },
    {
      folder: "hair",
      title: t.home.hair,
      href: "/book?category=Hair",
      services: inCategories("Hair"),
      cover: { src: "/images/svc-hair.jpg" },
      photos: [{ src: "/images/svc-hair.jpg", focus: "50% 62%" }],
      more: { href: "/services", label: t.home.seeServices },
    },
    {
      folder: "clothes",
      title: t.home.clothes,
      href: "/book?line=tailoring",
      services: services.filter((s) => s.service_line === "tailoring"),
      cover: { src: "/images/svc-alterations.jpg" },
      photos: [
        { src: "/images/svc-alterations.jpg" },
        { src: "/images/svc-sari.jpg" },
        { src: "/images/svc-repairs.jpg" },
      ],
      more: { href: "/services#tailoring", label: t.home.seeAlterations },
    },
  ].filter((card) => card.services.length > 0);

  return (
    <div className="home">
      <LocalBusinessSchema hours={hours} services={services} />

      <Story
        label={t.home.objectLabel}
        skip={t.home.skip}
        skipTo="#services"
        steps={[
          {
            word: t.home.words.silke,
            title: t.home.title,
          },
          {
            word: t.home.words.calm,
            title: t.home.chairTitle,
          },
          {
            word: t.home.words.colour,
            title: t.home.colourTitle,
            links: [{ href: "/designs", label: t.home.seeDesigns }],
          },
          {
            word: t.home.words.stitch,
            title: t.home.clothesTitle,
            links: [{ href: "/services#tailoring", label: t.home.seeAlterations }],
          },
        ]}
      />

      <Sewn>
        {/* Kept even when there are no cards, because the skip link above lands here. */}
        <section id="services">
          {cards.length > 0 && (
            <>
              <div className="home-ask">
                <div>
                  <h2>{t.home.cardsTitle}</h2>
                  <div className="story-links">
                    <Link href="/book" className="home-button">
                      {t.home.book}
                    </Link>
                    <Link href="/services" className="home-more">
                      {t.home.seeServices}
                    </Link>
                  </div>
                </div>
                <ul data-thread="" data-thread-phone="1.03 0">
                  {cards.map(({ folder, title, cover }) => (
                    <li key={folder}>
                      <a href={`#${folder}`}>
                        <span className="home-photo">
                          <Image
                            src={cover.src}
                            alt=""
                            fill
                            sizes="(max-width: 820px) 45vw, 20vw"
                            style={{ objectPosition: cover.focus }}
                          />
                        </span>
                        {title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              {/* One kind of service to a screen, each on the other side of the one before. */}
              <ul className="home-objects">
                {cards.map(({ folder, title, href, services: offered, photos, more }, i) => (
                  <li key={folder} id={folder}>
                    <span className="home-disc" data-thread="0.5 0.5">
                      <TurningObject folder={folder} />
                    </span>
                    <Reveal data-thread="" data-thread-phone={BESIDE[i % 2]}>
                      <h3>{title}</h3>
                      <ul className="home-menu">
                        {startingPoints(offered).map((service) => (
                          <li key={service.id}>
                            <Link href={`/book?service=${service.id}`}>
                              <span>{serviceName(service, locale)}</span>
                              <span>{formatPrice(service.price)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      {/* Decoration: the names and links around them say it all. */}
                      <div className="home-photos" aria-hidden>
                        {photos.map((photo) => (
                          <span key={photo.src} className="home-photo">
                            <Image
                              src={photo.src}
                              alt=""
                              fill
                              sizes="(max-width: 820px) 45vw, 20vw"
                              style={{ objectPosition: photo.focus }}
                            />
                          </span>
                        ))}
                      </div>
                      <div className="story-links">
                        <Link href={href} className="home-button">
                          {t.home.book}
                        </Link>
                        <Link href={more.href} className="home-more">
                          {more.label}
                        </Link>
                      </div>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Always on the page. Three or more reviews drift past in a slow loop (held still on hover,
            and laid out as a plain grid for anyone who prefers reduced motion). A new review arrives
            hidden and only appears once approved in Admin → Reviews. */}
        <section className="surface home-kind border-y py-16 sm:py-24" data-thread="0.5 0.5">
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
              <h3 className="font-heading mt-5 text-2xl font-medium">
                {t.testimonials.emptyTitle}
              </h3>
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

        {/* Set out like the label in a piece of clothing, and sewn on by the thread. */}
        <section id="visit" className="home-section scroll-mt-(--home-header)">
          <div className="home-label" data-thread-box>
            <h2>{t.home.visitTitle}</h2>
            <div className="home-label-columns">
              <div>
                <address className="text-xl leading-relaxed not-italic">
                  {businessInfo.address.line1}
                  <br />
                  {businessInfo.address.line2}
                  <br />
                  <a
                    href={businessInfo.phoneHref}
                    className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                  >
                    {businessInfo.phone}
                  </a>
                </address>
                <h3 className="sr-only">{t.visit.hours}</h3>
                <dl className="mt-6 text-lg">
                  {week.map((hour) => (
                    <div
                      key={hour.day_of_week}
                      className="flex justify-between gap-6 border-t py-2"
                    >
                      <dt>{t.days[hour.day_of_week]}</dt>
                      <dd className="tabular-nums">
                        {hour.is_closed || !hour.open_time || !hour.close_time
                          ? t.visit.closed
                          : `${hour.open_time.slice(0, 5)} – ${hour.close_time.slice(0, 5)}`}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/book?line=beauty" className="home-button">
                    {t.hero.bookBeautyCta}
                  </Link>
                  <Link href="/book?line=tailoring" className="home-button">
                    {t.hero.bookTailoringCta}
                  </Link>
                </div>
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
          </div>
        </section>
      </Sewn>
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
