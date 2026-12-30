import { cn } from "@/lib/utils";

/** The studio's name for customer pages, in the page's own headline type. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-heading inline-flex items-center text-[1.6rem]", className)}>
      {/* The typeface sits high on its line; this centres it by eye. */}
      <span className="pt-[0.2em] leading-none tracking-tight whitespace-nowrap">Silke Studio</span>
    </span>
  );
}
