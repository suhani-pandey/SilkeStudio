import { ViewTransition } from "react";

/**
 * Page-to-page motion. A template (unlike the layout) is created afresh on every navigation, so
 * this ViewTransition sees the old page leave and the new one arrive: the old content fades out
 * quickly, the new content rises and fades in a beat later. The header and the phone tab bar are
 * anchored separately (see globals.css), so only the content moves.
 *
 * `default="none"` keeps it still for everything that isn't a navigation, such as data refreshes.
 * Browsers without view transitions simply swap pages as before.
 */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
