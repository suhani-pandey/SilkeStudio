"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CALM, clamp, PHONE } from "@/components/home/frame-player";
import track from "@/components/home/story-track.json";
import { boxPath, sewnTo, smoothPath, type Point } from "@/components/home/thread-path";

/** Distance between points on the thread, and how many points go in one drawn piece. */
const GAP = 4;
const PIECE = 90;
/** One stitch and the space after it, in points. */
const STITCH = 4;
const STITCH_EVERY = 7;
/** Where the spool stands in the last picture above, as a share of its height. */
const SPOOL_FOOT = track.spool[track.spool.length - 1][1];
/** How far down the screen the needle works. */
const NEEDLE_AT = 0.68;

const SVG = "http://www.w3.org/2000/svg";
/** Drawn from the bottom up: soft shadow, dark edge, thread, and the light on its twist. */
const STRANDS = ["thread-shadow", "thread-edge", "thread-body", "thread-twist"];

const toPath = (points: Point[]) =>
  points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");

/**
 * The red thread. It leaves the spool at the end of the animation above, and a needle sews it down
 * the page as you scroll: behind everything marked `data-thread`, and at last around the box
 * marked `data-thread-box`. Each mark holds the x and y the thread goes through, as a share of the
 * element's size, or several of those separated by commas. `data-thread-phone` replaces them on a
 * phone, where the thread keeps to the edges so it never crosses the text.
 */
export function Sewn({ children }: { children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const topRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const svg = svgRef.current;
    const top = topRef.current;
    if (!wrap || !svg || !top) return;
    const calm = window.matchMedia(CALM).matches;

    let line: Point[] = [];
    let around: Point[] = [];
    let pieces: SVGGElement[] = [];
    let stitches: SVGGElement[] = [];
    // One needle behind the page, and one on top of it for the stitches.
    let needles: SVGImageElement[] = [];
    let needleLength = 0;
    let box = { top: 0, height: 0 };
    let sewn = 0;
    let drawn = -1;
    let frame = 0;

    function group(parent: SVGSVGElement, name: string, d: string) {
      const g = document.createElementNS(SVG, "g");
      g.setAttribute("class", name);
      for (const strand of STRANDS) {
        const path = document.createElementNS(SVG, "path");
        path.setAttribute("class", strand);
        path.setAttribute("d", d);
        g.append(path);
      }
      parent.append(g);
      return g;
    }

    function makeNeedle(parent: SVGSVGElement) {
      const image = document.createElementNS(SVG, "image");
      image.setAttribute("href", "/images/home-v3/needle.webp");
      image.setAttribute("width", String(needleLength));
      image.setAttribute("height", String((needleLength * 16) / 520));
      image.setAttribute("class", "thread-needle");
      parent.append(image);
      return image;
    }

    /** Measures where everything is and lays the thread out through it. */
    function layOut() {
      const origin = wrap!.getBoundingClientRect();
      const phone = window.matchMedia(PHONE).matches;
      const through: Point[] = [];
      // The spool stands at the bottom of the screen just above this block when the thread leaves.
      const spool = document.querySelector(".story-object")?.getBoundingClientRect();
      const pin = document.querySelector(".story-pin")?.getBoundingClientRect();
      if (spool && pin) {
        const lift = pin.bottom - spool.top - spool.height * SPOOL_FOOT;
        through.push({ x: spool.left - origin.left + spool.width * 0.5, y: -lift });
        // On a phone the last text stands right under the spool, so go around it.
        if (phone) through.push({ x: origin.width * 0.965, y: -lift * 0.62 });
      }
      for (const element of wrap!.querySelectorAll<HTMLElement>("[data-thread]")) {
        const rect = element.getBoundingClientRect();
        const { thread, threadPhone } = element.dataset;
        for (const pair of ((phone && threadPhone) || thread!).split(",")) {
          if (!pair) continue;
          const [x, y] = pair.trim().split(" ").map(Number);
          through.push({
            x: rect.left - origin.left + rect.width * x,
            y: rect.top - origin.top + rect.height * y,
          });
        }
      }
      const label = wrap!.querySelector<HTMLElement>("[data-thread-box]");
      around = [];
      if (label) {
        const rect = label.getBoundingClientRect();
        const inset = rect.width > 700 ? 20 : 11;
        box = { top: rect.top - origin.top, height: rect.height };
        const x = rect.left - origin.left + inset;
        const y = box.top + inset;
        around = boxPath(x, y, rect.width - inset * 2, rect.height - inset * 2, 14, GAP);
        through.push({ x: x + rect.width / 2 - inset, y });
      }

      line = smoothPath(through, GAP);
      svg!.replaceChildren();
      top!.replaceChildren();
      pieces = [];
      for (let i = 0; i < line.length; i += PIECE) pieces.push(group(svg!, "thread-piece", ""));
      stitches = [];
      for (let i = 2; i + STITCH < around.length; i += STITCH_EVERY) {
        stitches.push(group(top!, "thread-stitch", toPath(around.slice(i, i + STITCH + 1))));
      }
      needleLength = phone ? 104 : 170;
      needles = [makeNeedle(svg!), makeNeedle(top!)];
      drawn = -1;
    }

    /** How much should be sewn at this scroll position. */
    function goal() {
      if (calm) return line.length + around.length;
      const read = window.innerHeight * NEEDLE_AT - wrap!.getBoundingClientRect().top;
      const upTo = sewnTo(line, read);
      if (upTo < line.length) return upTo;
      // The last stitch lands when the whole box is on screen, or its lower half on a small one.
      const span = Math.max(240, box.height * 0.75 - window.innerHeight * (1 - NEEDLE_AT) * 0.5);
      return line.length + around.length * clamp((read - box.top - 30) / span);
    }

    function draw() {
      const now = Math.round(sewn);
      if (now === drawn) return;
      const inLine = Math.min(now, line.length);
      pieces.forEach((piece, i) => {
        const from = i * PIECE;
        const count = clamp(inLine - from, 0, PIECE);
        if (piece.dataset.count === String(count)) return;
        piece.dataset.count = String(count);
        // One point more than its share, so the pieces meet.
        const d = count > 1 ? toPath(line.slice(from, Math.min(inLine, from + count + 1))) : "";
        for (const path of piece.children) path.setAttribute("d", d);
      });
      stitches.forEach((stitch, i) => {
        stitch.toggleAttribute("data-on", now >= line.length + 2 + i * STITCH_EVERY + STITCH);
      });

      const all = now < line.length || !around.length ? line : around;
      const at = clamp(all === line ? now : now - line.length, 1, all.length - 2);
      const tip = all[Math.min(at, all.length - 1)];
      const before = all[Math.max(0, at - 5)];
      const after = all[Math.min(all.length - 1, at + 5)];
      if (tip && before && after) {
        const angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI;
        // The thread is tied through the eye, a little in from the blunt end.
        const transform = `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)}) rotate(${angle.toFixed(1)}) translate(${(-needleLength * 0.09).toFixed(1)} ${(-(needleLength * 16) / 1040).toFixed(1)})`;
        for (const needle of needles) needle.setAttribute("transform", transform);
      }
      needles[0].toggleAttribute("data-on", all === line && now > 2 && !calm);
      needles[1].toggleAttribute("data-on", all !== line && !calm);
      drawn = now;
    }

    function tick() {
      frame = 0;
      const target = goal();
      sewn += (target - sewn) * (calm ? 1 : 0.07);
      if (Math.abs(target - sewn) < 0.6) sewn = target;
      draw();
      if (sewn !== target) wake();
    }
    const wake = () => {
      frame ||= requestAnimationFrame(tick);
    };

    // Runs once straight away, and again whenever fonts, reviews or the window change the layout.
    const sizes = new ResizeObserver(() => {
      layOut();
      wake();
    });
    sizes.observe(wrap);
    window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("scroll", wake);
    };
  }, []);

  return (
    <div ref={wrapRef} className="sewn">
      <svg ref={svgRef} className="thread" aria-hidden />
      {children}
      <svg ref={topRef} className="thread" aria-hidden />
    </div>
  );
}
