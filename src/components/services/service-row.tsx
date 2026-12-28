import Link from "next/link";
import { formatDuration, formatPrice } from "@/lib/format";
import { serviceIncludes } from "@/lib/service-details";
import { serviceDescription, serviceName } from "@/lib/service-locale";
import type { Service } from "@/lib/database.types";
import type { Locale } from "@/lib/i18n/config";

/**
 * One line of the price list: the name, one quiet line under it, the price and time, and Book.
 * The whole row books that service. Styles: site-theme.css.
 */
export function ServiceRow({
  service,
  locale,
  bookLabel,
  brief = false,
}: {
  service: Service;
  locale: Locale;
  bookLabel: string;
  /** Leaves out what's included, for the short list on the home page. */
  brief?: boolean;
}) {
  // What's included says more than the description, so the description only stands in for it.
  const includes = serviceIncludes(service.name, locale)
    .map((item, i) => (i === 0 ? item : item.charAt(0).toLowerCase() + item.slice(1)))
    .join(", ");
  return (
    <li>
      <Link href={`/book?service=${service.id}`} className="service-row">
        <span className="service-name">{serviceName(service, locale)}</span>
        {!brief && (
          <span className="service-incl">{includes || serviceDescription(service, locale)}</span>
        )}
        <span className="service-price">{formatPrice(service.price)}</span>
        <span className="service-time">{formatDuration(service.duration_minutes)}</span>
        <span className="service-book">{bookLabel}</span>
      </Link>
    </li>
  );
}
