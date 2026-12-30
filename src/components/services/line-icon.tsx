import { Scissors } from "lucide-react";
import type { ServiceLine } from "@/lib/database.types";

/** The sign for each half of the studio: a nail polish bottle for beauty, scissors for alterations. */
export function LineIcon({ line }: { line: ServiceLine }) {
  if (line === "tailoring") return <Scissors aria-hidden strokeWidth={1.6} />;
  // Drawn like the lucide icons around it, which have no nail polish.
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
      <path d="M9.5 10V3.6c0-.9.7-1.6 1.6-1.6h1.8c.9 0 1.6.7 1.6 1.6V10" />
      <path d="M8.5 10h7l1.9 3.1c.4.6.6 1.3.6 2V20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4.9c0-.7.2-1.4.6-2z" />
      <path d="M6 16.5h12" />
    </svg>
  );
}
