import "server-only";

import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { Service } from "@/lib/database.types";

/** How far back bookings count towards "most booked". */
const WINDOW_DAYS = 180;
/** Below this many bookings in the window, a ranking says more about chance than taste. */
const MIN_BOOKINGS = 10;
const SHOWN = 4;

/**
 * Bookings per service over the last six months, cancelled ones left out. Appointments are private,
 * so this reads them with the service key on the server and returns only the counts. Without the
 * key (local development) it returns nothing and the home page falls back to a curated pick.
 */
const loadBookingCounts = unstable_cache(
  async (): Promise<Record<string, number>> => {
    const admin = createAdminClient();
    if (!admin) return {};

    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await admin
      .from("appointment_services")
      .select("service_id, appointment:appointments!inner(status, start_at)")
      .neq("appointment.status", "cancelled")
      .gte("appointment.start_at", since);

    if (error) {
      console.error("Could not count bookings for popular services", error.message);
      return {};
    }

    const counts: Record<string, number> = {};
    for (const row of data ?? []) counts[row.service_id] = (counts[row.service_id] ?? 0) + 1;
    return counts;
  },
  ["service-booking-counts"],
  // Six hours is plenty: the ranking only needs to drift with the seasons.
  { tags: [CACHE_TAGS.services], revalidate: 6 * 60 * 60 },
);

export interface PopularServices {
  services: Service[];
  /** "bookings" when ranked by real bookings; "curated" when there isn't enough data yet. */
  basis: "bookings" | "curated";
}

export async function getPopularServices(active: Service[]): Promise<PopularServices> {
  const counts = await loadBookingCounts();
  const total = active.reduce((sum, service) => sum + (counts[service.id] ?? 0), 0);

  if (total >= MIN_BOOKINGS) {
    const ranked = active
      .filter((service) => (counts[service.id] ?? 0) > 0)
      .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || a.sort_order - b.sort_order)
      .slice(0, SHOWN);
    if (ranked.length >= 2) return { services: ranked, basis: "bookings" };
  }

  // Not enough history to call anything "most booked", so show the lead service of each category
  // instead — three beauty and one tailoring, so both halves of the studio are represented — and
  // let the heading say "signature" rather than claim a popularity it can't back up.
  const leads = new Map<string, Service>();
  for (const service of active)
    if (!leads.has(service.category)) leads.set(service.category, service);
  const firsts = [...leads.values()];
  const beauty = firsts.filter((s) => (s.service_line ?? "beauty") === "beauty").slice(0, 3);
  const tailoring = firsts
    .filter((s) => s.service_line === "tailoring")
    .slice(0, SHOWN - beauty.length);
  return { services: [...beauty, ...tailoring], basis: "curated" };
}
