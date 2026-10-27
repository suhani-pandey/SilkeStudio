import { businessInfo, socialLinks } from "@/lib/business-info";
import { bookingTerms } from "@/lib/booking-terms";
import { BOOKING_WINDOW_DAYS } from "@/lib/dates";
import { formatDuration, formatPrice } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { BusinessHour, NailDesign, Service } from "@/lib/database.types";

/**
 * Everything the assistant knows, as short passages, each about one thing.
 *
 * There is no fixed-size text splitting here: the site's information already comes in natural
 * units (one service, one rule, one design), and a passage that is exactly one of those is what
 * search should return. Every fact is taken from somewhere the site already shows it, so the
 * assistant can't know something a visitor couldn't read for themselves, and editing the price
 * list or the terms is all it takes to change its answers.
 *
 * Passages are written in English. The embeddings are multilingual, so Danish questions still
 * find them, and Claude answers in whatever language the customer writes in. Service and design
 * names carry their Danish versions too, so a search for "gelé negle" can match on the words.
 */
export type KnowledgeKind = "studio" | "hours" | "terms" | "service" | "design";

export interface KnowledgeChunk {
  /** Stable across rebuilds, so an unchanged passage keeps its embedding. */
  id: string;
  kind: KnowledgeKind;
  title: string;
  /** Where a customer can read more; shown under the answer as its source. */
  url: string;
  content: string;
}

export interface KnowledgeSources {
  services: Service[];
  hours: BusinessHour[];
  designs: NailDesign[];
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function buildKnowledgeChunks({ services, hours, designs }: KnowledgeSources) {
  const active = services.filter((s) => s.active);
  const servicesById = new Map(active.map((s) => [s.id, s]));

  return [
    ...studioChunks(),
    hoursChunk(hours),
    ...termsChunks(),
    ...active.map(serviceChunk),
    ...designs.filter((d) => d.active).map((d) => designChunk(d, servicesById)),
  ];
}

function studioChunks(): KnowledgeChunk[] {
  const t = getDictionary("en");
  const { address, phone } = businessInfo;

  return [
    {
      id: "studio:about",
      kind: "studio",
      title: "About Silke Studio",
      url: "/",
      content: [
        t.hero.body,
        t.story.body,
        `${t.twoTrades.beautyTitle}: ${t.twoTrades.beautyBody}`,
        `${t.twoTrades.tailoringTitle}: ${t.twoTrades.tailoringBody}`,
        `${t.trust.one}. ${t.trust.two}. ${t.trust.three}.`,
      ].join("\n"),
    },
    {
      id: "studio:contact",
      kind: "studio",
      title: "Address and contact",
      url: "/",
      content: [
        `Silke Studio is at ${address.line1}, ${address.line2}.`,
        `Phone: ${phone}. Call to book, to cancel within 24 hours, or if you're running late.`,
        `Photos and videos of finished work are on TikTok: ${socialLinks.tiktok}`,
        `Instagram: ${socialLinks.instagram}`,
      ].join("\n"),
    },
    {
      id: "studio:booking",
      kind: "studio",
      title: "How to book",
      url: "/book",
      content: [
        `Book online on the booking page. ${t.booking.body} ${t.trust.one}.`,
        `Choose one or more services, pick a day and a time, then give your name, phone number and email. Several services can be booked in one visit, and the calendar sets aside the time for all of them.`,
        `Free times can be booked up to ${BOOKING_WINDOW_DAYS} days ahead, today included.`,
        `After booking you get a booking code. ${t.confirmation.referenceHint}`,
        `To look up or cancel a booking, go to "Find your booking": ${t.lookup.body}`,
        `Customers can book as a guest, or create an account to see their bookings under "My appointments".`,
        t.policy.trouble,
      ].join("\n"),
    },
    {
      id: "studio:alterations",
      kind: "studio",
      title: "How alterations are booked",
      url: "/book?line=tailoring",
      content: [
        t.servicesPage.tailoringBlurb,
        `${t.booking.waitTitle}: ${t.booking.waitBody}`,
        `${t.booking.dropoffTitle}: ${t.booking.dropoffBody}`,
      ].join("\n"),
    },
    {
      id: "studio:designs",
      kind: "studio",
      title: "Nail design catalogue",
      url: "/designs",
      content: [
        t.designs.body,
        `Each design can be booked straight from the designs page with "${t.designs.bookThis}".`,
        t.gallery.tiktokNote,
      ].join("\n"),
    },
  ];
}

function hoursChunk(hours: BusinessHour[]): KnowledgeChunk {
  // Monday first, the way people read a week.
  const ordered = [...hours].sort((a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7));
  const lines = ordered.map((h) => {
    const day = WEEKDAYS[h.day_of_week] ?? `Day ${h.day_of_week}`;
    return h.is_closed || !h.open_time || !h.close_time
      ? `${day}: closed`
      : `${day}: ${h.open_time.slice(0, 5)}–${h.close_time.slice(0, 5)}`;
  });

  return {
    id: "studio:hours",
    kind: "hours",
    title: "Opening hours",
    url: "/",
    content: [
      "Opening hours (local time in Høje Taastrup):",
      ...lines,
      "Which times are still free on a given day depends on existing bookings.",
    ].join("\n"),
  };
}

function termsChunks(): KnowledgeChunk[] {
  return bookingTerms("en").map((section) => ({
    id: `terms:${slug(section.title)}`,
    kind: "terms" as const,
    title: `Booking terms: ${section.title}`,
    url: "/terms",
    content: section.body,
  }));
}

function serviceChunk(service: Service): KnowledgeChunk {
  const tailoring = service.service_line === "tailoring";
  const lines = [
    `${service.name}${service.name_da ? ` (in Danish: ${service.name_da})` : ""} — ${
      tailoring ? "clothing alteration" : "beauty treatment"
    }, in the ${service.category}${service.category_da ? ` / ${service.category_da}` : ""} category.`,
    `Price: ${formatPrice(service.price)}. Takes about ${formatDuration(service.duration_minutes)}.`,
  ];
  if (service.description) lines.push(service.description);
  if (service.description_da) lines.push(`In Danish: ${service.description_da}`);
  if (tailoring) {
    lines.push(
      service.dropoff_minutes != null
        ? `Can be done while you wait, or dropped off and collected later (a ${formatDuration(service.dropoff_minutes)} hand-over slot).`
        : "Done while you wait; this one can't be dropped off.",
    );
  }

  return {
    id: `service:${service.id}`,
    kind: "service",
    title: service.name,
    url: `/services#${service.service_line}`,
    content: lines.join("\n"),
  };
}

function designChunk(design: NailDesign, servicesById: Map<string, Service>): KnowledgeChunk {
  const service = design.service_id ? servicesById.get(design.service_id) : undefined;
  const lines = [
    `Nail design "${design.name}"${design.name_da ? ` (in Danish: ${design.name_da})` : ""}, in the ${design.category} style.`,
  ];
  if (design.description) lines.push(design.description);
  if (service) {
    lines.push(`Booked as ${service.name}, ${formatPrice(service.price)}.`);
  }

  return {
    id: `design:${design.id}`,
    kind: "design",
    title: `Design: ${design.name}`,
    url: "/designs",
    content: lines.join("\n"),
  };
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
