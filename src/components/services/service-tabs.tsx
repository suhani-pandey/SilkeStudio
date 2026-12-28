"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "cn";

interface Tab {
  /** Also the part after # in the address, so /services#tailoring opens on that tab. */
  id: string;
  label: string;
  content: ReactNode;
  /** Ids of things inside this tab that a link can point at, so the link opens the right tab. */
  anchors?: string[];
}

const listeners = new Set<() => void>();
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("hashchange", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("hashchange", onChange);
  };
}

/**
 * Shows one list at a time. Every list is in the page, so search engines still see all prices.
 *
 * `look="pills"` is for many short choices, side by side and sliding sideways on a phone. With
 * `inAddress={false}` the choice stays out of the address, for a page holding several sets of tabs.
 */
export function ServiceTabs({
  tabs,
  label,
  look = "switch",
  inAddress = true,
  className,
}: {
  tabs: Tab[];
  label: string;
  look?: "switch" | "pills";
  inAddress?: boolean;
  className?: string;
}) {
  const [picked, setPicked] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const address = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
  const hash = inAddress ? address : picked;
  const active = (tabs.find((tab) => tab.id === hash || tab.anchors?.includes(hash)) ?? tabs[0]).id;

  // The browser can't scroll to something in a tab that was still hidden when the page opened.
  useEffect(() => {
    if (inAddress && hash && hash !== active) document.getElementById(hash)?.scrollIntoView();
  }, [inAddress, hash, active]);

  function choose(id: string) {
    if (!inAddress) return setPicked(id);
    window.history.replaceState(window.history.state, "", `#${id}`);
    listeners.forEach((listener) => listener());
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (tabs.findIndex((tab) => tab.id === active) + step + tabs.length) % tabs.length;
    choose(tabs[next].id);
    (listRef.current?.children[next] as HTMLElement).focus();
  }

  const pills = look === "pills";

  return (
    <div className={className}>
      {tabs.length > 1 && (
        <div
          ref={listRef}
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
          className={
            pills
              ? "snap-row -mx-(--home-side) flex scroll-px-(--home-side) gap-2 overflow-x-auto px-(--home-side) py-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
              : "bg-muted flex shrink-0 rounded-full p-1 sm:w-fit"
          }
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-controls={`panel-${tab.id}`}
              aria-selected={tab.id === active}
              tabIndex={tab.id === active ? 0 : -1}
              onClick={() => choose(tab.id)}
              className={cn(
                "focus-visible:ring-ring min-h-12 rounded-full px-5 text-base font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3",
                pills ? "shrink-0" : "flex-1 sm:min-w-40",
                tab.id === active
                  ? "bg-primary text-primary-foreground"
                  : pills
                    ? "bg-card hover:text-highlight"
                    : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role={tabs.length > 1 ? "tabpanel" : undefined}
          id={`panel-${tab.id}`}
          aria-labelledby={tabs.length > 1 ? `tab-${tab.id}` : undefined}
          hidden={tab.id !== active}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
