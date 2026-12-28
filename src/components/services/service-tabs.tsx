"use client";

import { useRef, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "cn";

interface Tab {
  /** Also the part after # in the address, so /services#tailoring opens on that tab. */
  id: string;
  label: string;
  content: ReactNode;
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

/** Shows one list at a time. Every list is in the page, so search engines still see all prices. */
export function ServiceTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const listRef = useRef<HTMLDivElement>(null);
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
  const active = tabs.some((tab) => tab.id === hash) ? hash : tabs[0].id;

  function choose(id: string) {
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

  return (
    <div>
      {tabs.length > 1 && (
        <div
          ref={listRef}
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
          className="bg-muted flex rounded-full p-1 sm:w-fit"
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
                "focus-visible:ring-ring min-h-12 flex-1 rounded-full px-5 text-base font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 sm:min-w-48",
                tab.id === active
                  ? "bg-primary text-primary-foreground"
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
