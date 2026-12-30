"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";

/**
 * The kinds of service as a row of words that stays under the header on a phone: tap one to jump
 * to its prices. The word for the part being read is underlined.
 */
export function CategoryStrip({
  items,
  label,
}: {
  items: { id: string; label: string }[];
  label: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(items[0].id);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const strip = ref.current;
      // Zero while this list's tab is hidden, or on a computer, where the strip isn't shown.
      if (!strip?.offsetHeight) return;
      const line = strip.getBoundingClientRect().bottom + 80;
      const passed = items.filter(
        ({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line,
      );
      setActive((passed.at(-1) ?? items[0]).id);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [items]);

  // Keep the underlined word in view when the row is wider than the phone.
  useEffect(() => {
    const strip = ref.current;
    const word = strip?.querySelector<HTMLElement>(`[href="#${CSS.escape(active)}"]`);
    if (strip && word)
      strip.scrollTo({ left: word.offsetLeft - (strip.clientWidth - word.offsetWidth) / 2 });
  }, [active]);

  return (
    <nav ref={ref} aria-label={label} className="word-strip category-strip">
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          aria-current={item.id === active ? "true" : undefined}
          className={cn("word", item.id === active && "word-on")}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
