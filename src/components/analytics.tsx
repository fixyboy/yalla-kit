import Script from "next/script";

/**
 * Privacy-friendly analytics, enabled by env var (see .env.example).
 * Umami is the kit's recommended provider (real free tier, cookieless,
 * no consent banner needed); Plausible is supported as the alternative.
 * Exactly one loads; with neither var set this renders nothing, so the
 * kit ships analytics-free by default.
 *
 * Track conversions (not just pageviews) with trackEvent() from
 * src/lib/analytics.ts.
 */
export function Analytics() {
  const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

  if (umamiWebsiteId) {
    return (
      <Script
        defer
        data-website-id={umamiWebsiteId}
        src="https://cloud.umami.is/script.js"
      />
    );
  }

  if (plausibleDomain) {
    return (
      <Script
        defer
        data-domain={plausibleDomain}
        src="https://plausible.io/js/script.js"
      />
    );
  }

  return null;
}
