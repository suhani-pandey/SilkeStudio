"use server";

import { revalidatePath, updateTag } from "next/cache";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { createClient } from "@/lib/supabase/server";
import { SALON_TIMEZONE } from "@/lib/business-info";
import { salonDayKey, salonDayRange } from "@/lib/salon-time";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { refreshAssistantKnowledgeLater } from "@/lib/assistant/sync-knowledge";
import { isUserFacingDbError, runAction, UserError, type ActionResult } from "@/lib/action-result";
import { readyForCollectionMessage, sendSms } from "@/lib/sms";
import type {
  AppointmentStatus,
  BusinessHour,
  Service,
  ServiceLine,
  NailDesign,
} from "@/lib/database.types";

function revalidateAdmin() {
  revalidatePath("/admin");
  revalidatePath("/admin/appointments");
  revalidatePath("/admin/calendar");
}

// ---------- Appointments ----------

export async function listAppointments(range?: { fromISO: string; toISO: string }) {
  const supabase = await createClient();
  let query = supabase
    .from("appointments")
    .select("*, appointment_services(service:services(*))")
    .order("start_at", { ascending: true });

  if (range) {
    query = query.gte("start_at", range.fromISO).lte("start_at", range.toISO);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Everything on the studio's calendar day containing `date` — not the server's UTC day. */
export async function listAppointmentsForDay(date: Date) {
  const { from, to } = salonDayRange(salonDayKey(date));
  return listAppointments({ fromISO: from.toISOString(), toISO: to.toISOString() });
}

export interface AdminCreateAppointmentInput {
  serviceIds: string[];
  startAtISO: string;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  notes?: string;
}

export async function adminCreateAppointment(
  input: AdminCreateAppointmentInput,
): Promise<ActionResult> {
  return runAction(async () => {
    await adminCreateAppointmentOrThrow(input);
    return null;
  });
}

async function adminCreateAppointmentOrThrow(input: AdminCreateAppointmentInput) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_booking", {
    p_service_ids: input.serviceIds,
    p_start_at: input.startAtISO,
    p_guest_name: input.guestName,
    p_guest_phone: input.guestPhone,
    p_guest_email: input.guestEmail ?? null,
    p_notes: input.notes ?? null,
    p_booked_by: "owner",
  });

  if (error) {
    if (error.code === "23P01") {
      throw new UserError("That time slot overlaps an existing appointment.");
    }
    if (isUserFacingDbError(error)) throw new UserError(error.message);
    throw new Error(error.message);
  }

  revalidateAdmin();
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus) {
  const supabase = await createClient();
  const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidateAdmin();
  revalidatePath("/my-appointments");
}

/**
 * Tells a customer their garment is finished. Booking a second appointment for the hand-back would
 * mean guessing a date at drop-off and cluttering the calendar with two-minute slots, so the
 * collection itself stays informal — this just makes sure they know.
 */
export async function markReadyForCollection(
  appointmentId: string,
  readyByDate: string,
): Promise<ActionResult<{ texted: boolean }>> {
  return runAction(() => markReadyForCollectionOrThrow(appointmentId, readyByDate));
}

async function markReadyForCollectionOrThrow(appointmentId: string, readyByDate: string) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("mark_ready_for_collection", {
    p_appointment_id: appointmentId,
    p_ready_by: readyByDate,
  });
  if (error) {
    if (isUserFacingDbError(error)) throw new UserError(error.message);
    throw new Error(error.message);
  }

  // Most customers book as guests and have no account to be notified in, so the text is the
  // channel that actually reaches them. A failure here must not undo the state change above.
  const { data: appointment } = await supabase
    .from("appointments")
    .select("guest_phone, appointment_services(service:services(name))")
    .eq("id", appointmentId)
    .single();

  let texted = false;
  if (appointment?.guest_phone) {
    const names =
      appointment.appointment_services
        ?.map((row) => row.service?.name)
        .filter(Boolean)
        .join(", ") || "alteration";

    texted = await sendSms(
      appointment.guest_phone,
      readyForCollectionMessage({
        services: names,
        readyFrom: formatInTimeZone(
          new Date(`${readyByDate}T12:00:00Z`),
          SALON_TIMEZONE,
          "EEEE d MMMM",
        ),
      }),
    );
  }

  revalidateAdmin();
  revalidatePath("/booking");
  revalidatePath("/my-appointments");
  return { texted };
}

export async function rescheduleAppointment(id: string, startAtISO: string): Promise<ActionResult> {
  return runAction(async () => {
    await rescheduleAppointmentOrThrow(id, startAtISO);
    return null;
  });
}

async function rescheduleAppointmentOrThrow(id: string, startAtISO: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ start_at: startAtISO })
    .eq("id", id);
  if (error) {
    if (error.code === "23P01") {
      throw new UserError("That time slot overlaps an existing appointment.");
    }
    throw new Error(error.message);
  }
  revalidateAdmin();
  revalidatePath("/my-appointments");
}

// ---------- Services ----------

export async function listAllServices(): Promise<Service[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export interface ServiceInput {
  name: string;
  category: string;
  price: number;
  durationMinutes: number;
  bufferMinutes: number;
  /** Which half of the business this belongs to. */
  serviceLine: ServiceLine;
  /** Alterations only: the short hand-over slot when the garment is left behind. */
  dropoffMinutes?: number | null;
  description?: string;
  /** Danish display copy. Blank falls back to the English above. */
  nameDa?: string;
  descriptionDa?: string;
  categoryDa?: string;
  active: boolean;
  sortOrder: number;
}

export async function createService(input: ServiceInput): Promise<Service> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .insert({
      name: input.name,
      category: input.category,
      price: input.price,
      duration_minutes: input.durationMinutes,
      buffer_minutes: input.bufferMinutes,
      service_line: input.serviceLine,
      dropoff_minutes: input.serviceLine === "tailoring" ? (input.dropoffMinutes ?? 15) : null,
      description: input.description || null,
      name_da: input.nameDa || null,
      description_da: input.descriptionDa || null,
      category_da: input.categoryDa || null,
      active: input.active,
      sort_order: input.sortOrder,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  updateTag(CACHE_TAGS.services);
  refreshAssistantKnowledgeLater();
  revalidatePath("/admin/services");
  revalidatePath("/services");
  revalidatePath("/book");
  return data;
}

export async function updateService(id: string, input: ServiceInput) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update({
      name: input.name,
      category: input.category,
      price: input.price,
      duration_minutes: input.durationMinutes,
      buffer_minutes: input.bufferMinutes,
      service_line: input.serviceLine,
      dropoff_minutes: input.serviceLine === "tailoring" ? (input.dropoffMinutes ?? 15) : null,
      description: input.description || null,
      name_da: input.nameDa || null,
      description_da: input.descriptionDa || null,
      category_da: input.categoryDa || null,
      active: input.active,
      sort_order: input.sortOrder,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CACHE_TAGS.services);
  refreshAssistantKnowledgeLater();
  revalidatePath("/admin/services");
  revalidatePath("/services");
  revalidatePath("/book");
}

export async function deleteService(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CACHE_TAGS.services);
  refreshAssistantKnowledgeLater();
  revalidatePath("/admin/services");
  revalidatePath("/services");
  revalidatePath("/book");
}

// ---------- Business hours ----------

export async function listBusinessHours(): Promise<BusinessHour[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("business_hours").select("*").order("day_of_week");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function updateBusinessHours(
  dayOfWeek: number,
  input: { openTime: string | null; closeTime: string | null; isClosed: boolean },
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("business_hours")
    .update({ open_time: input.openTime, close_time: input.closeTime, is_closed: input.isClosed })
    .eq("day_of_week", dayOfWeek);
  if (error) throw new Error(error.message);
  updateTag(CACHE_TAGS.businessHours);
  refreshAssistantKnowledgeLater();
  revalidatePath("/admin/availability");
  revalidatePath("/book");
}

// ---------- Availability blocks (time off) ----------

export async function listAvailabilityBlocks() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("availability_blocks")
    .select("*")
    .gte("end_at", new Date().toISOString())
    .order("start_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Blocked time within a window — the calendar needs past dates too, unlike the settings list. */
export async function listAvailabilityBlocksInRange(fromISO: string, toISO: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("availability_blocks")
    .select("*")
    .lt("start_at", toISO)
    .gt("end_at", fromISO)
    .order("start_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/**
 * Blocks a slice of one day, e.g. 14:00–15:00 on the 12th. Times are entered as salon
 * wall-clock and converted here, so they stay correct whatever timezone the browser is in.
 */
export async function blockTimeOnDate(input: {
  date: string; // yyyy-MM-dd
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  reason?: string;
}) {
  const startAt = fromZonedTime(`${input.date}T${input.startTime}:00`, SALON_TIMEZONE);
  const endAt = fromZonedTime(`${input.date}T${input.endTime}:00`, SALON_TIMEZONE);

  if (endAt <= startAt) throw new Error("End time must be after start time.");

  const supabase = await createClient();
  const { error } = await supabase.from("availability_blocks").insert({
    start_at: startAt.toISOString(),
    end_at: endAt.toISOString(),
    reason: input.reason || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/availability");
  revalidatePath("/admin/calendar");
  revalidatePath("/book");
}

export async function createAvailabilityBlock(input: {
  startAtISO: string;
  endAtISO: string;
  reason?: string;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("availability_blocks").insert({
    start_at: input.startAtISO,
    end_at: input.endAtISO,
    reason: input.reason || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/availability");
  revalidatePath("/book");
}

export async function deleteAvailabilityBlock(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("availability_blocks").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/availability");
  revalidatePath("/admin/calendar");
  revalidatePath("/book");
}

// ---------- Recurring weekly time off ----------

export async function listRecurringTimeOff() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recurring_time_off")
    .select("*")
    .order("day_of_week")
    .order("start_time");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createRecurringTimeOff(input: {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  reason?: string;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("recurring_time_off").insert({
    day_of_week: input.dayOfWeek,
    start_time: input.startTime,
    end_time: input.endTime,
    reason: input.reason || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/availability");
  revalidatePath("/book");
}

export async function deleteRecurringTimeOff(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("recurring_time_off").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/availability");
  revalidatePath("/book");
}

// ---------- Testimonials ----------

export async function listTestimonials() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export interface TestimonialInput {
  authorName: string;
  quote: string;
  rating: number | null;
  isPublished: boolean;
  sortOrder: number;
}

export async function createTestimonial(input: TestimonialInput) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("testimonials")
    .insert({
      author_name: input.authorName,
      quote: input.quote,
      rating: input.rating,
      is_published: input.isPublished,
      sort_order: input.sortOrder,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  updateTag(CACHE_TAGS.testimonials);
  revalidatePath("/");
  revalidatePath("/admin/testimonials");
  return data;
}

export async function updateTestimonial(id: string, input: TestimonialInput) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("testimonials")
    .update({
      author_name: input.authorName,
      quote: input.quote,
      rating: input.rating,
      is_published: input.isPublished,
      sort_order: input.sortOrder,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CACHE_TAGS.testimonials);
  revalidatePath("/");
  revalidatePath("/admin/testimonials");
}

export async function deleteTestimonial(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CACHE_TAGS.testimonials);
  revalidatePath("/");
  revalidatePath("/admin/testimonials");
}

// ---------- Nail design catalogue ----------

export interface NailDesignInput {
  name: string;
  nameDa?: string;
  category: string;
  categoryDa?: string;
  description?: string;
  descriptionDa?: string;
  imagePath: string;
  colourHex?: string | null;
  serviceId?: string | null;
  active: boolean;
  sortOrder: number;
}

export async function listNailDesigns(): Promise<NailDesign[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("nail_designs")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

function toRow(input: NailDesignInput) {
  return {
    name: input.name,
    name_da: input.nameDa || null,
    category: input.category,
    category_da: input.categoryDa || null,
    description: input.description || null,
    description_da: input.descriptionDa || null,
    image_path: input.imagePath,
    colour_hex: input.colourHex || null,
    service_id: input.serviceId || null,
    active: input.active,
    sort_order: input.sortOrder,
  };
}

function revalidateDesigns() {
  updateTag(CACHE_TAGS.nailDesigns);
  refreshAssistantKnowledgeLater();
  revalidatePath("/admin/designs");
  revalidatePath("/designs");
  revalidatePath("/book");
}

export async function createNailDesign(input: NailDesignInput) {
  const supabase = await createClient();
  const { error } = await supabase.from("nail_designs").insert(toRow(input));
  if (error) throw new Error(error.message);
  revalidateDesigns();
}

export async function updateNailDesign(id: string, input: NailDesignInput) {
  const supabase = await createClient();
  const { error } = await supabase.from("nail_designs").update(toRow(input)).eq("id", id);
  if (error) throw new Error(error.message);
  revalidateDesigns();
}

export async function deleteNailDesign(id: string, imagePath: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("nail_designs").delete().eq("id", id);
  if (error) throw new Error(error.message);

  // The row is what customers see, so a failed file cleanup must not fail the delete — it only
  // leaves an orphaned image in the bucket.
  const { error: storageError } = await supabase.storage.from("nail-designs").remove([imagePath]);
  if (storageError) console.error("Could not remove design image", storageError.message);

  revalidateDesigns();
}
