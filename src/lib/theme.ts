/**
 * Light and dark mode without a library.
 *
 * The visitor's system setting decides until they press the toggle; after that their choice is
 * remembered in localStorage. The `dark` class on <html> is the single source of truth: CSS reads
 * it, and so does anything in React that needs to know (see useResolvedTheme).
 */
export const THEME_STORAGE_KEY = "silke-theme";

/**
 * Runs inline in <head>, before first paint, so a dark-mode visitor never sees a white flash.
 * It also follows the system setting live for as long as the visitor hasn't picked one.
 */
export const themeInitScript = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)},r=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),s=localStorage.getItem(k);r.classList.toggle("dark",s==="dark"||(s!=="light"&&m.matches));m.addEventListener("change",function(e){if(!localStorage.getItem(k))r.classList.toggle("dark",e.matches)})}catch(e){}})()`;

export type ResolvedTheme = "light" | "dark";

export function currentTheme(): ResolvedTheme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

/**
 * Switches theme and remembers the choice.
 *
 * Where the browser supports view transitions, the whole page is snapshotted and the new theme
 * cross-fades over the old one as a single image — every colour, border and photo scrim changes
 * in perfect step, with nothing flickering. Older browsers fall back to transitioning each
 * element's colours (the `theme-transition` class). Visitors who prefer reduced motion get an
 * instant switch.
 */
export function setTheme(theme: ResolvedTheme) {
  const root = document.documentElement;
  const apply = () => {
    root.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Private mode or blocked storage: the switch still works for this visit.
    }
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }

  if (typeof document.startViewTransition === "function") {
    root.classList.add("theme-switching");
    const transition = document.startViewTransition(apply);
    transition.finished.finally(() => root.classList.remove("theme-switching"));
    return;
  }

  root.classList.add("theme-transition");
  apply();
  window.setTimeout(() => root.classList.remove("theme-transition"), 650);
}
