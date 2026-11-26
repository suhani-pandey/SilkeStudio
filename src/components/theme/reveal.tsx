"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";

let observer: IntersectionObserver | null = null;

function watch(element: Element) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-revealed", "");
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  observer.observe(element);
}

/**
 * Brings its content in when it scrolls into view: "rise" fades and lifts it, "clip" wipes it up
 * from the bottom edge (for photographs). `delay` staggers siblings.
 *
 * The hiding CSS only applies once a Reveal has added `reveal-ready` to <html>, and only for people
 * who haven't asked for reduced motion, so content is never lost if scripts fail. Anything already
 * on screen when it hydrates is shown at once rather than animated. The attribute is set on the DOM
 * directly, after this element has hydrated, so server and client markup always agree.
 */
export function Reveal({
  delay = 0,
  variant = "rise",
  style,
  ...props
}: HTMLAttributes<HTMLDivElement> & { delay?: number; variant?: "rise" | "clip" }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const onScreen = element.getBoundingClientRect().top < window.innerHeight;
    if (onScreen || !("IntersectionObserver" in window)) {
      element.setAttribute("data-revealed", "");
    } else {
      watch(element);
    }
    document.documentElement.classList.add("reveal-ready");
    return () => observer?.unobserve(element);
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={variant}
      style={
        { ...style, ...(delay ? { "--reveal-delay": `${delay}ms` } : {}) } as React.CSSProperties
      }
      {...props}
    />
  );
}
