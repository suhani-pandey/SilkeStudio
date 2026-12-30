"use client";

import { useEffect, useState } from "react";

const DURATION = 420;
// How long after a move starts a new push is ignored: long enough for the push itself to build up.
const SETTLE = 320;

/**
 * Makes one scroll move exactly one section, and tells the header when it lies over the opening
 * photo (home.css reads `data-over-hero`).
 *
 * Phones do the first part on their own through CSS scroll snapping. A mouse wheel or trackpad
 * keeps sending movement long after the push, so here the rest of the same push is ignored. Where
 * home.css turns snapping off (very short windows, reduced motion), scrolling is left alone.
 */
export function HomeScroll() {
  const [overHero, setOverHero] = useState(true);
  // Snapping waits for the whole page: while it was still streaming in, the footer was the only
  // place to snap to, so the page opened scrolled down to it.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sections = [...document.querySelectorAll<HTMLElement>(".home-screen, body > footer")];
    let moving = false;
    let startedAt = -SETTLE;
    let target = 0;
    let frame = 0;
    let lastTime = 0;
    let lastPush = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setOverHero(entry.isIntersecting);
        setReady(true);
      },
      { rootMargin: "-49% 0px -49% 0px" },
    );
    observer.observe(sections[0]);

    // The footer can be shorter than the window, so its place is the end of the page.
    const places = () => {
      const end = root.scrollHeight - window.innerHeight;
      return sections.map((s) => Math.min(end, s.getBoundingClientRect().top + window.scrollY));
    };
    const nearest = (all: number[]) =>
      all.reduce(
        (best, y, i) =>
          Math.abs(y - window.scrollY) < Math.abs(all[best] - window.scrollY) ? i : best,
        0,
      );
    const leaveAlone = () =>
      (!moving && getComputedStyle(root).scrollSnapType === "none") ||
      document.querySelector('[role="dialog"]') !== null;
    // With larger text a section can be taller than the window: read to its end first.
    const moreToRead = (section: HTMLElement, direction: number) => {
      const box = section.getBoundingClientRect();
      if (box.height <= window.innerHeight + 2) return false;
      return direction > 0 ? box.bottom > window.innerHeight + 2 : box.top < -2;
    };

    const go = (index: number) => {
      const all = places();
      const from = window.scrollY;
      const next = Math.max(0, Math.min(all.length - 1, index));
      const to = Math.round(all[next]);
      if (Math.abs(to - from) < 2) return;
      cancelAnimationFrame(frame);
      moving = true;
      target = next;
      root.style.scrollSnapType = "none";
      const start = performance.now();
      startedAt = start;
      const step = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - start) / DURATION));
        // Sets off at once and slows into place. "instant", because the site's own smooth scrolling
        // (globals.css) would otherwise start a second animation on every frame.
        const eased = 1 - (1 - k) ** 3;
        window.scrollTo({ top: from + (to - from) * eased, behavior: "instant" });
        if (k < 1) {
          frame = requestAnimationFrame(step);
        } else {
          root.style.scrollSnapType = "";
          moving = false;
        }
      };
      frame = requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (event.ctrlKey || sideways || !event.deltaY || leaveAlone()) return;
      const direction = Math.sign(event.deltaY);
      const here = moving ? target : nearest(places());
      if (!moving && moreToRead(sections[here], direction)) return;
      event.preventDefault();
      const now = event.timeStamp;
      const push = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 33 : 1);
      const isNew = now - lastTime > 120 || (push > lastPush * 1.5 && push > 20);
      lastTime = now;
      lastPush = push;
      if (isNew && performance.now() - startedAt > SETTLE) go(here + direction);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const element = event.target as HTMLElement;
      const typing = element.closest("input, textarea, select");
      const withModifier = event.altKey || event.ctrlKey || event.metaKey;
      if (event.defaultPrevented || withModifier || typing || leaveAlone()) return;
      const space = event.key === " " && !element.closest("a, button");
      const direction = space
        ? event.shiftKey
          ? -1
          : 1
        : { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[event.key];
      if (!direction) return;
      const here = moving ? target : nearest(places());
      if (!moving && moreToRead(sections[here], direction)) return;
      event.preventDefault();
      if (!event.repeat || !moving) go(here + direction);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      root.style.scrollSnapType = "";
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return <span hidden data-over-hero={overHero || undefined} data-snap={ready || undefined} />;
}
