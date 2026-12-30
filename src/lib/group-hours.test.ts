import { describe, expect, it } from "vitest";
import { groupHours } from "@/lib/group-hours";

const day = (day_of_week: number, open?: string, close?: string) => ({
  day_of_week,
  is_closed: !open,
  open_time: open ?? null,
  close_time: close ?? null,
});

describe("groupHours", () => {
  it("joins days in a row with the same hours, from Monday to Sunday", () => {
    const week = [
      day(0),
      ...[1, 2, 3, 4, 5].map((d) => day(d, "10:00:00", "19:00:00")),
      day(6, "10:00:00", "17:00:00"),
    ];
    expect(groupHours(week)).toEqual([
      { from: 1, to: 5, open: "10:00–19:00" },
      { from: 6, to: 6, open: "10:00–17:00" },
      { from: 0, to: 0, open: null },
    ]);
  });

  it("keeps days apart when another day sits between them", () => {
    const week = [day(1, "10:00:00", "19:00:00"), day(2), day(3, "10:00:00", "19:00:00")];
    expect(groupHours(week)).toHaveLength(3);
  });

  it("joins a closed weekend across Saturday and Sunday", () => {
    expect(groupHours([day(0), day(6)])).toEqual([{ from: 6, to: 0, open: null }]);
  });
});
