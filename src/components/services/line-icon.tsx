import { Scissors } from "lucide-react";
import type { ServiceLine } from "@/lib/database.types";

/**
 * The sign on each large button: a nail polish bottle for nails and beauty, scissors for
 * alterations and a comb for hair.
 */
export function LineIcon({ line }: { line: ServiceLine | "hair" }) {
  if (line === "tailoring") return <Scissors aria-hidden strokeWidth={1.6} />;
  // Drawn like the lucide icons around it, which have no nail polish or comb.
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {line === "hair" ? (
        <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5V18M3 6.5V18M3 10h18M6.6 10v8M10.2 10v8M13.8 10v8M17.4 10v8" />
      ) : (
        <>
          <path d="M9.5 10V3.6c0-.9.7-1.6 1.6-1.6h1.8c.9 0 1.6.7 1.6 1.6V10" />
          <path d="M8.5 10h7l1.9 3.1c.4.6.6 1.3.6 2V20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4.9c0-.7.2-1.4.6-2z" />
          <path d="M6 16.5h12" />
        </>
      )}
    </svg>
  );
}
