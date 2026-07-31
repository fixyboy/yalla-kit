/**
 * Client-side custom event tracking. The website script (see
 * src/components/analytics.tsx) auto-tracks pageviews; call trackEvent to
 * record CONVERSIONS that matter (sign-up completed, checkout started,
 * plan upgraded), which is what tells you the funnel is working.
 *
 * Safe no-op everywhere it can't run: server side, before the analytics
 * script loads, or when no provider is configured. So you can sprinkle
 * trackEvent calls freely without guarding each one.
 *
 * Usage (client component or handler):
 *   import { trackEvent } from "@/lib/analytics";
 *   trackEvent("signup_completed", { plan: "pro" });
 */

type EventData = Record<string, string | number | boolean>;

// Umami and Plausible both attach a global; type just what we call.
declare global {
  interface Window {
    umami?: {
      track: (event: string, data?: EventData) => void;
    };
    plausible?: (event: string, options?: { props?: EventData }) => void;
  }
}

export function trackEvent(event: string, data?: EventData): void {
  if (typeof window === "undefined") return;
  try {
    if (window.umami) {
      window.umami.track(event, data);
    } else if (window.plausible) {
      window.plausible(event, data ? { props: data } : undefined);
    }
  } catch {
    // Analytics must never break the app; swallow any provider error.
  }
}
