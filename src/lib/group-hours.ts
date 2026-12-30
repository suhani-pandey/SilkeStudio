import type { BusinessHour } from "@/lib/database.types";

type Hour = Pick<BusinessHour, "day_of_week" | "is_closed" | "open_time" | "close_time">;

export interface HourGroup {
  /** Days as in the database: 0 is Sunday. */
  from: number;
  to: number;
  /** Such as "10:00–19:00", or null when closed. */
  open: string | null;
}

/** Opening hours from Monday, with days in a row that share the same hours joined into one line. */
export function groupHours(hours: Hour[]): HourGroup[] {
  const groups: HourGroup[] = [];
  const fromMonday = (hour: Hour) => (hour.day_of_week + 6) % 7;
  for (const hour of [...hours].sort((a, b) => fromMonday(a) - fromMonday(b))) {
    const open =
      hour.is_closed || !hour.open_time || !hour.close_time
        ? null
        : `${hour.open_time.slice(0, 5)}–${hour.close_time.slice(0, 5)}`;
    const last = groups.at(-1);
    if (last && last.open === open && (last.to + 1) % 7 === hour.day_of_week) {
      last.to = hour.day_of_week;
    } else {
      groups.push({ from: hour.day_of_week, to: hour.day_of_week, open });
    }
  }
  return groups;
}
