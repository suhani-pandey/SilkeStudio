import { cn } from "@/lib/utils";

/** The studio's name for customer pages: the needle mark, then the name in the page's own type. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-heading inline-flex items-center gap-2 text-[1.7rem]", className)}>
      <svg
        viewBox="14 14 62 54"
        aria-hidden
        className="stroke-highlight h-[0.95em] w-auto"
        fill="none"
        strokeWidth={4}
        strokeLinecap="round"
      >
        <path d="M18 62 L54 26" />
        <circle cx="20" cy="60" r="3.2" />
        <path d="M54 26 C 62 18, 72 22, 70 32 C 68 41, 56 42, 58 32" />
      </svg>
      <span className="leading-none tracking-tight whitespace-nowrap">Silke Studio</span>
    </span>
  );
}
