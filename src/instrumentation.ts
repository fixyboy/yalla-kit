import * as Sentry from "@sentry/nextjs";

/**
 * Next.js instrumentation hook. Loads the right Sentry config per runtime;
 * each config self-gates on SENTRY_DSN, so this is a no-op until configured.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Captures errors thrown in nested React Server Components. Safe when
// Sentry is not initialized: it simply has nothing to report to.
export const onRequestError = Sentry.captureRequestError;
