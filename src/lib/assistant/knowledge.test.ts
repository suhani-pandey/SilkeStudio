import { describe, expect, it } from "vitest";
import { buildKnowledgeChunks } from "@/lib/assistant/knowledge";
import type { BusinessHour, NailDesign, Service } from "@/lib/database.types";

function service(overrides: Partial<Service> = {}): Service {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Gel manicure",
    category: "Nails",
    price: 350,
    duration_minutes: 60,
    buffer_minutes: 0,
    service_line: "beauty",
    dropoff_minutes: null,
    description: "Long-lasting gel polish.",
    name_da: "Gelé-manicure",
    description_da: null,
    category_da: "Negle",
    active: true,
    sort_order: 0,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function hour(day: number, open: string | null, close: string | null): BusinessHour {
  return {
    id: `h${day}`,
    day_of_week: day,
    open_time: open,
    close_time: close,
    is_closed: !open,
  };
}

const design: NailDesign = {
  id: "22222222-2222-2222-2222-222222222222",
  name: "Milky French",
  name_da: null,
  category: "French",
  category_da: null,
  description: "Soft milky base with a fine white tip.",
  description_da: null,
  image_path: "milky.jpg",
  colour_hex: null,
  service_id: "11111111-1111-1111-1111-111111111111",
  active: true,
  sort_order: 0,
  created_at: "2026-01-01T00:00:00Z",
};

describe("buildKnowledgeChunks", () => {
  const chunks = buildKnowledgeChunks({
    services: [
      service(),
      service({
        id: "33333333-3333-3333-3333-333333333333",
        name: "Trouser hem",
        category: "Hemming",
        service_line: "tailoring",
        dropoff_minutes: 15,
        name_da: null,
        category_da: null,
        description: null,
      }),
      service({ id: "44444444-4444-4444-4444-444444444444", name: "Retired", active: false }),
    ],
    hours: [hour(0, null, null), hour(1, "10:00:00", "18:00:00"), hour(6, "09:00", "14:00")],
    designs: [design, { ...design, id: "55555555-5555-5555-5555-555555555555", active: false }],
  });
  const byId = new Map(chunks.map((c) => [c.id, c]));

  it("gives every passage a unique id", () => {
    expect(new Set(chunks.map((c) => c.id)).size).toBe(chunks.length);
  });

  it("describes a service with its price, time and Danish name", () => {
    const chunk = byId.get("service:11111111-1111-1111-1111-111111111111");
    expect(chunk?.url).toBe("/services#beauty");
    expect(chunk?.content).toContain("Gelé-manicure");
    expect(chunk?.content).toMatch(/350/);
    expect(chunk?.content).toContain("1 hr");
    expect(chunk?.content).toContain("Long-lasting gel polish.");
  });

  it("says whether an alteration can be dropped off", () => {
    const chunk = byId.get("service:33333333-3333-3333-3333-333333333333");
    expect(chunk?.content).toContain("dropped off and collected");
    expect(chunk?.content).toContain("15 min");
  });

  it("leaves out services and designs that aren't on offer", () => {
    expect(byId.has("service:44444444-4444-4444-4444-444444444444")).toBe(false);
    expect(byId.has("design:55555555-5555-5555-5555-555555555555")).toBe(false);
  });

  it("lists opening hours Monday first, with closed days marked", () => {
    const lines = byId.get("studio:hours")!.content.split("\n");
    expect(lines.indexOf("Monday: 10:00–18:00")).toBeLessThan(lines.indexOf("Sunday: closed"));
    expect(lines).toContain("Saturday: 09:00–14:00");
  });

  it("includes every section of the booking terms, so it can't contradict /terms", () => {
    const terms = chunks.filter((c) => c.kind === "terms");
    expect(terms.map((c) => c.id)).toEqual([
      "terms:booking",
      "terms:running-late",
      "terms:cancellation",
      "terms:payment-and-refunds",
      "terms:feedback",
    ]);
    expect(byId.get("terms:cancellation")?.content).toContain("24 hours");
  });

  it("links a design to the service it's booked as", () => {
    expect(byId.get(`design:${design.id}`)?.content).toContain("Booked as Gel manicure");
  });
});
