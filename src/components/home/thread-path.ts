export interface Point {
  x: number;
  y: number;
}

/** A smooth curve through the given points, as points `gap` apart along its length. */
export function smoothPath(through: Point[], gap: number): Point[] {
  if (through.length < 2) return through;
  const fine: Point[] = [];
  for (let i = 0; i < through.length - 1; i++) {
    const [a, b, c, d] = [through[i - 1] ?? through[i], through[i], through[i + 1], through[i + 2]];
    const e = d ?? c;
    for (let j = 0; j < 80; j++) {
      const t = j / 80;
      const at = (p: number, q: number, r: number, s: number) =>
        0.5 *
        (2 * q +
          (r - p) * t +
          (2 * p - 5 * q + 4 * r - s) * t * t +
          (3 * q - p - 3 * r + s) * t ** 3);
      fine.push({ x: at(a.x, b.x, c.x, e.x), y: at(a.y, b.y, c.y, e.y) });
    }
  }
  fine.push(through[through.length - 1]);
  return spaced(fine, gap);
}

/** The outline of a box with rounded corners, from the middle of its top edge, clockwise. */
export function boxPath(x: number, y: number, w: number, h: number, r: number, gap: number) {
  const points: Point[] = [{ x: x + w / 2, y }];
  const corners = [
    [x + w - r, y + r, -90],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90],
    [x + r, y + r, 180],
  ];
  for (const [cx, cy, from] of corners) {
    for (let k = 0; k <= 12; k++) {
      const a = ((from + (k / 12) * 90) * Math.PI) / 180;
      points.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
  }
  points.push({ x: x + w / 2, y });
  return spaced(points, gap);
}

/** The same line, as points an equal distance apart. */
function spaced(line: Point[], gap: number): Point[] {
  const out = [line[0]];
  let left = gap;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    let done = 0;
    while (length - done >= left) {
      done += left;
      left = gap;
      out.push({ x: a.x + ((b.x - a.x) * done) / length, y: a.y + ((b.y - a.y) * done) / length });
    }
    left -= length - done;
  }
  return out;
}

/**
 * How many points of the line have been sewn once the page is read down to `y`: everything before
 * the line first goes below it. Where the line loops back up, the loop is finished in one go.
 */
export function sewnTo(line: Point[], y: number): number {
  const next = line.findIndex((point) => point.y > y);
  return next === -1 ? line.length : next;
}
