import * as Sentry from "@sentry/nextjs";

/**
 * Edge-runtime Sentry init (proxy/middleware and edge routes). Same gate
 * as the server config: no DSN, no init.
 */
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  });
}
