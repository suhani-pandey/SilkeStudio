"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";

interface Tab {
  /** Also the part after # in the address, so /services#tailoring opens on that tab. */
  id: string;
  label: string;
  /** With icons the tabs become two large buttons, coloured by `data-line` (the id). */
  icon?: ReactNode;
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
 * With `inAddress={false}` the choice stays out of the address, for a page holding several sets of tabs.
 */
export function ServiceTabs({
  tabs,
  label,
  inAddress = true,
  className,
}: {
  tabs: Tab[];
  label: string;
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

  return (
    <div className={className}>
      {tabs.length > 1 && (
        <div
          ref={listRef}
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
          className={tabs.some((tab) => tab.icon) ? "line-buttons" : "tabs-line"}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-line={tab.icon ? tab.id : undefined}
              id={`tab-${tab.id}`}
              aria-controls={`panel-${tab.id}`}
              aria-selected={tab.id === active}
              tabIndex={tab.id === active ? 0 : -1}
              onClick={() => choose(tab.id)}
            >
              {tab.icon}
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
