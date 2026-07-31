import * as Sentry from "@sentry/nextjs";

/**
 * Server-side Sentry init. Runs only when SENTRY_DSN is set, so the app
 * ships with zero error-tracking overhead until you opt in. Copy your DSN
 * from the Sentry project settings into .env.local (see the checklist).
 */
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    // Lower this in high-traffic production to control quota; 0 disables
    // performance tracing while still capturing errors.
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  });
}
