import { notFound } from "next/navigation";

/**
 * Catch-all for URLs that match no route within a locale, so visitors get
 * the localized not-found page instead of the bare Next.js default.
 */
export default function CatchAllNotFound() {
  notFound();
}
