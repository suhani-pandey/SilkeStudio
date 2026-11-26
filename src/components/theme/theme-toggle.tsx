"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "cn";
import { currentTheme, setTheme } from "@/lib/theme";

/**
 * Both icons are rendered and CSS shows the right one, so the server and the browser agree on the
 * markup even though only the browser knows the theme — no hydration mismatch, no icon flicker.
 */
export function ThemeToggle({ label, className }: { label: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setTheme(currentTheme() === "dark" ? "light" : "dark")}
      className={cn(
        "hover:bg-muted focus-visible:ring-ring/50 inline-flex size-11 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-3 active:scale-95",
        className,
      )}
    >
      <Moon className="size-[1.15rem] dark:hidden" aria-hidden />
      <Sun className="hidden size-[1.15rem] dark:block" aria-hidden />
    </button>
  );
}
