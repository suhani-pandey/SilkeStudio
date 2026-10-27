import { endOfDay, startOfDay } from "date-fns";
import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeAvailableSlots, type Interval } from "@/lib/availability";
import { SALON_TIMEZONE } from "@/lib/business-info";
import type { Database, Fulfilment } from "@/lib/database.types";

/**
 * Free start times for a set of services on one studio day, as ISO strings.
 *
 * Takes the Supabase client as an argument so the same query serves the booking screen (the
 * visitor's own session) and the chat assistant (an anonymous client, because its lookups run
 * while the answer streams, after the request's cookies are out of reach). Row-level security
 * gives both the same answer: only active services, and busy times without anyone's details.
 */
export async function loadAvailableSlots(
  supabase: SupabaseClient<Database>,
  serviceIds: string[],
  dateISO: string,
  excludeAppointmentId?: string,
  fulfilment: Fulfilment = "appointment",
): Promise<string[]> {
  if (serviceIds.length === 0) return [];

  // Work in the salon's timezone throughout: which calendar day this is, and which weekday's
  // opening hours apply, must both be decided there rather than on the server's clock.
  const date = new Date(dateISO);
  const dayKey = formatInTimeZone(date, SALON_TIMEZONE, "yyyy-MM-dd");
  const zoned = toZonedTime(date, SALON_TIMEZONE);
  const dayOfWeek = zoned.getDay();
  const dayStart = startOfDay(zoned);
  const dayEnd = endOfDay(zoned);

  const [
    { data: services, error: servicesError },
    { data: hours },
    { data: busyRows, error: busyError },
  ] = await Promise.all([
    // Selecting * rather than naming dropoff_minutes: on a database that hasn't had the
    // tailoring migration applied yet the column simply isn't there, and naming it would fail
    // the whole query and leave customers staring at a booking page with no times on it.
    supabase.from("services").select("*").in("id", serviceIds).eq("active", true),
    supabase.from("business_hours").select("*").eq("day_of_week", dayOfWeek).single(),
    // Taken slots come from a database function so guests (who can't read appointments) still
    // see accurate availability instead of every slot looking free.
    supabase.rpc("busy_intervals", {
      p_from: dayStart.toISOString(),
      p_to: dayEnd.toISOString(),
      p_exclude_appointment: excludeAppointmentId ?? null,
    }),
  ]);

  if (servicesError) throw new Error(servicesError.message);
  if (busyError) throw new Error(busyError.message);
  if (!services || services.length === 0) return [];

  // A drop-off only needs the hand-over slot — the sewing happens afterwards, not while the
  // customer stands there — so it books a fraction of the time the same job would take to wait for.
  const durationMinutes = services.reduce(
    (sum, s) => sum + (fulfilment === "dropoff" ? (s.dropoff_minutes ?? 15) : s.duration_minutes),
    0,
  );
  // One turnaround covers the whole visit, so take the longest of the chosen services.
  const bufferMinutes = Math.max(0, ...services.map((s) => s.buffer_minutes ?? 0));

  const busy: Interval[] = (busyRows ?? []).map((row) => ({
    start: new Date(row.busy_start),
    end: new Date(row.busy_end),
  }));

  const slots = computeAvailableSlots({
    dayKey,
    openTime: hours?.open_time ?? null,
    closeTime: hours?.close_time ?? null,
    isClosed: hours?.is_closed ?? true,
    durationMinutes,
    bufferMinutes,
    busy,
  });

  return slots.map((s) => s.toISOString());
}
