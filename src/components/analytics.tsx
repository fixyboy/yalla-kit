import Script from "next/script";

/**
 * Privacy-friendly analytics, enabled by env var (see .env.example).
 * Exactly one provider loads; with neither var set this renders nothing,
 * so the kit ships analytics-free by default. Both options are cookieless
 * (no consent banner needed) and have free tiers.
 */
export function Analytics() {
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

  if (plausibleDomain) {
    return (
      <Script
        defer
        data-domain={plausibleDomain}
        src="https://plausible.io/js/script.js"
      />
    );
  }

  if (umamiWebsiteId) {
    return (
      <Script
        defer
        data-website-id={umamiWebsiteId}
        src="https://cloud.umami.is/script.js"
      />
    );
  }

  return null;
}
