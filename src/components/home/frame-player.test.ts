import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { frameUrl, HERO_FRAMES, loadOrder, nearestFrame, OBJECT_FRAMES } from "./frame-player";

describe("loadOrder", () => {
  it("fetches every frame exactly once, spread out first", () => {
    const order = loadOrder(160);
    expect(order.slice(0, 3)).toEqual([0, 8, 16]);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 160 }, (_, i) => i));
  });

  it("skips frames to save data but keeps the first and the last", () => {
    const order = loadOrder(24, 4);
    expect([...order].sort((a, b) => a - b)).toEqual([0, 4, 8, 12, 16, 20, 23]);
  });
});

describe("nearestFrame", () => {
  it("returns the closest one that has loaded", () => {
    const frames = ["a", undefined, undefined, undefined, "e"];
    expect(nearestFrame(frames, 1)).toBe("a");
    expect(nearestFrame(frames, 3)).toBe("e");
    expect(nearestFrame(frames, 40)).toBe("e");
  });

  it("returns nothing before the first one arrives", () => {
    expect(nearestFrame([], 5)).toBeUndefined();
  });
});

describe("the pictures", () => {
  it("are all there", () => {
    const folders = [
      ...["hero", "hero-small"].map((folder) => ({ folder, count: HERO_FRAMES })),
      ...["nails", "skin", "hair", "clothes"].map((folder) => ({ folder, count: OBJECT_FRAMES })),
    ];
    const missing = folders.flatMap(({ folder, count }) =>
      Array.from({ length: count }, (_, i) => frameUrl(folder, i)).filter(
        (url) => !existsSync(join(process.cwd(), "public", url)),
      ),
    );
    expect(missing).toEqual([]);
  });
});
