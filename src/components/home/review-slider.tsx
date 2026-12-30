"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Sets of the same reviews beside each other, so there is always more to either side.
const COPIES = 5;
const SPEED = 45; // Pixels a second.
const REST = 4000; // How long it stays still after someone has moved it.

/**
 * Reviews that drift past on their own and can be moved by hand: swipe, drag with the mouse, use
 * the arrows or a sideways scroll. They hold still while touched, hovered or focused, and never
 * drift for anyone who prefers reduced motion.
 */
export function ReviewSlider({
  reviews,
  previous,
  next,
  children,
}: {
  reviews: { id: string; card: ReactNode }[];
  previous: string;
  next: string;
  /** Shown beside the arrows. */
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const holdUntil = useRef(0);

  /** Jumps back to the same review in the middle set, which looks like nothing happened. */
  function recentre(box: HTMLElement) {
    const set = box.firstElementChild!.scrollWidth / COPIES;
    const middle = Math.floor(COPIES / 2) * set;
    if (box.scrollLeft >= middle && box.scrollLeft < middle + set) return;
    box.scrollLeft = middle + (box.scrollLeft % set);
  }

  useEffect(() => {
    const box = ref.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let visible = false;
    let hovered = false;
    let touching = false;
    let drag: { x: number; left: number } | null = null;
    // Kept here because some browsers round scrollLeft, and would never move by half a pixel.
    let place = 0;

    const hold = () => {
      holdUntil.current = performance.now() + REST;
    };
    const drift = (now: number) => {
      const passed = Math.min(50, now - last);
      last = now;
      const busy = hovered || touching || drag || box.matches(":has(:focus-visible)");
      if (!busy && !still.matches && now > holdUntil.current) {
        if (Math.abs(place - box.scrollLeft) > 2) place = box.scrollLeft;
        place += (SPEED * passed) / 1000;
        box.scrollLeft = place;
        recentre(box);
        if (Math.abs(place - box.scrollLeft) > 2) place = box.scrollLeft;
      }
      if (visible) frame = requestAnimationFrame(drift);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      visible = entry.isIntersecting;
      last = performance.now();
      if (visible) frame = requestAnimationFrame(drift);
    });
    recentre(box);
    observer.observe(box);

    const onTouchStart = () => {
      touching = true;
      recentre(box);
    };
    const onTouchEnd = () => {
      touching = false;
      hold();
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) hold();
    };
    const onEnter = (event: PointerEvent) => {
      hovered = event.pointerType === "mouse";
    };
    const onLeave = () => {
      hovered = false;
    };
    // Touch screens scroll the row themselves; a mouse needs this to drag it.
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      recentre(box);
      drag = { x: event.clientX, left: box.scrollLeft };
      box.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (drag) box.scrollLeft = drag.left - (event.clientX - drag.x);
    };
    const onUp = () => {
      if (drag) hold();
      drag = null;
    };

    const events = new AbortController();
    const options = { passive: true, signal: events.signal };
    box.addEventListener("touchstart", onTouchStart, options);
    box.addEventListener("touchend", onTouchEnd, options);
    box.addEventListener("touchcancel", onTouchEnd, options);
    box.addEventListener("wheel", onWheel, options);
    box.addEventListener("pointerenter", onEnter, options);
    box.addEventListener("pointerleave", onLeave, options);
    box.addEventListener("pointerdown", onDown, options);
    box.addEventListener("pointermove", onMove, options);
    box.addEventListener("pointerup", onUp, options);
    box.addEventListener("pointercancel", onUp, options);
    return () => {
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  function step(direction: number) {
    const box = ref.current!;
    recentre(box);
    holdUntil.current = performance.now() + REST;
    // To the next card's edge, so a review always ends up whole.
    const width = box.firstElementChild!.scrollWidth / (COPIES * reviews.length);
    const side = parseFloat(getComputedStyle(box).scrollPaddingLeft);
    const at = (box.scrollLeft + side) / width;
    const target = direction > 0 ? Math.floor(at + 0.05) + 1 : Math.ceil(at - 0.05) - 1;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ left: target * width - side, behavior: calm ? "instant" : "smooth" });
  }

  return (
    <>
      <div ref={ref} className="home-marquee">
        <ul>
          {Array.from({ length: COPIES }, (_, copy) =>
            reviews.map((review) => (
              <li key={`${review.id}-${copy}`} aria-hidden={copy > 0 || undefined}>
                {review.card}
              </li>
            )),
          )}
        </ul>
      </div>
      <div className="home-review-actions">
        {children}
        <div>
          <button type="button" aria-label={previous} onClick={() => step(-1)}>
            <ChevronLeft aria-hidden />
          </button>
          <button type="button" aria-label={next} onClick={() => step(1)}>
            <ChevronRight aria-hidden />
          </button>
        </div>
      </div>
    </>
  );
}
