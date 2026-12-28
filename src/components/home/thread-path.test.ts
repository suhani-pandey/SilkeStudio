import { describe, expect, it } from "vitest";
import { boxPath, sewnTo, smoothPath } from "./thread-path";

const gaps = (line: { x: number; y: number }[]) =>
  line.slice(1).map((p, i) => Math.hypot(p.x - line[i].x, p.y - line[i].y));

describe("the thread's path", () => {
  it("goes through its points with even spacing", () => {
    const line = smoothPath(
      [
        { x: 0, y: 0 },
        { x: 300, y: 200 },
        { x: 0, y: 400 },
      ],
      4,
    );
    expect(Math.min(...line.map((p) => Math.hypot(p.x - 300, p.y - 200)))).toBeLessThan(4);
    expect(Math.max(...gaps(line))).toBeLessThan(4.1);
    expect(Math.min(...gaps(line))).toBeGreaterThan(3.5);
  });

  it("goes all the way around a box and back to where it started", () => {
    const line = boxPath(10, 20, 400, 300, 24, 4);
    const end = line[line.length - 1];
    expect(Math.hypot(end.x - 210, end.y - 20)).toBeLessThan(4.1);
    expect(Math.max(...line.map((p) => p.x))).toBeCloseTo(410, 0);
    expect(Math.max(...line.map((p) => p.y))).toBeCloseTo(320, 0);
  });

  it("sews only what has been read down to", () => {
    const line = [0, 10, 20, 15, 12, 30].map((y) => ({ x: 0, y }));
    expect(sewnTo(line, -5)).toBe(0);
    expect(sewnTo(line, 12)).toBe(2);
    expect(sewnTo(line, 21)).toBe(5);
    expect(sewnTo(line, 99)).toBe(6);
  });
});
