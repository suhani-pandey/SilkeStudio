import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { categoryBanner } from "@/lib/category-images";
import { HAIR_PHOTOS, INSPIRATION_PHOTOS } from "@/lib/design-inspiration";

const inPublic = (src: string) => existsSync(join(process.cwd(), "public", src));

describe("design photos", () => {
  const all = [...INSPIRATION_PHOTOS, ...HAIR_PHOTOS];

  it("all exist in public/", () => {
    expect(all.filter((photo) => !inPublic(photo.src)).map((photo) => photo.id)).toEqual([]);
  });

  it("have ids of their own, since saved looks and shared links use them", () => {
    expect(new Set(all.map((photo) => photo.id)).size).toBe(all.length);
  });

  it("exist for every category strip on the services page", () => {
    for (const name of [
      "Nails",
      "Face",
      "Hair",
      "Body",
      "Alterations",
      "Sari & occasion",
      "Repairs",
    ])
      expect(inPublic(categoryBanner(name).src), name).toBe(true);
  });
});
