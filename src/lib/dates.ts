import { addDays, startOfDay } from "date-fns";

/** How many days ahead, today included, a customer can pick on the booking screen. */
export const BOOKING_WINDOW_DAYS = 21;

export function nextBookableDays(count: number, from: Date = new Date()) {
  return Array.from({ length: count }, (_, i) => addDays(startOfDay(from), i));
}
