/**
 * Picks which Postgres driver Drizzle should use for a given connection
 * string. Neon (`*.neon.tech`) is a serverless HTTP driver, a good fit for
 * scale-to-zero hosting: no long-lived TCP connection to keep warm. Supabase
 * and anything else uses postgres.js over a normal TCP connection.
 *
 * `override` comes from the DATABASE_DRIVER env var and always wins, useful
 * for pointing a non-neon.tech URL (a proxy, a custom domain) at the Neon
 * driver, or forcing postgres.js against a neon.tech URL.
 */
export function resolveDbDriver(
  databaseUrl: string,
  override?: string,
): "neon" | "postgres" {
  if (override === "neon") return "neon";
  if (override === "postgres") return "postgres";

  let host = "";
  try {
    host = new URL(databaseUrl).hostname;
  } catch {
    host = databaseUrl;
  }
  if (host.endsWith(".neon.tech") || host.includes(".neon.tech")) {
    return "neon";
  }
  return "postgres";
}
