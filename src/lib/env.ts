import { z } from "zod";

/**
 * Environment access goes through this module so that a missing or malformed
 * variable fails with an actionable message instead of a cryptic runtime error.
 * Validation is lazy: the app builds and the marketing pages render even
 * before Supabase is configured.
 */

const supabaseEnvSchema = z.object({
  url: z.url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL (https://<project>.supabase.co)"),
  anonKey: z
    .string()
    .min(20, "NEXT_PUBLIC_SUPABASE_ANON_KEY looks too short to be a real key"),
});

function readSupabaseEnv() {
  return supabaseEnvSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

export function hasSupabaseEnv(): boolean {
  return readSupabaseEnv().success;
}

export function getSupabaseEnv(): { url: string; anonKey: string } {
  const parsed = readSupabaseEnv();
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join("\n");
    throw new Error(
      `Supabase is not configured.\n${issues}\n` +
        "Copy .env.example to .env.local and fill in the values. " +
        "See docs/human-setup-checklist.md for where to find them.",
    );
  }
  return parsed.data;
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

/**
 * Direct Postgres connection string (Supabase session pooler). Server-only,
 * connects as the postgres role and BYPASSES RLS: used by Drizzle for
 * webhooks and admin queries. Never expose with NEXT_PUBLIC_.
 */
export function hasDatabaseEnv(): boolean {
  return (process.env.DATABASE_URL ?? "").startsWith("postgres");
}

export function getDatabaseEnv(): { databaseUrl: string } {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl || !databaseUrl.startsWith("postgres")) {
    throw new Error(
      "DATABASE_URL is not set. Copy the Session pooler connection string " +
        "from the Supabase dashboard (Connect button) into .env.local. " +
        "See docs/human-setup-checklist.md.",
    );
  }
  return { databaseUrl };
}

/** Stripe: secret key enables checkout/portal; webhook secret the webhook. */
export function hasStripeEnv(): boolean {
  return (process.env.STRIPE_SECRET_KEY ?? "").length >= 20;
}

export function getStripeEnv(): { secretKey: string } {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || secretKey.length < 20) {
    throw new Error(
      "STRIPE_SECRET_KEY is not set. Create a restricted key in the Stripe " +
        "dashboard and put it in .env.local. See docs/human-setup-checklist.md.",
    );
  }
  return { secretKey };
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error(
      "STRIPE_WEBHOOK_SECRET is not set. Copy it from the webhook endpoint " +
        "in the Stripe dashboard (or `stripe listen`) into .env.local.",
    );
  }
  return secret;
}

/** Polar: access token enables checkout/portal; webhook secret the webhook. */
export function hasPolarEnv(): boolean {
  return (process.env.POLAR_ACCESS_TOKEN ?? "").length >= 20;
}

export function getPolarEnv(): {
  accessToken: string;
  server: "production" | "sandbox";
} {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken || accessToken.length < 20) {
    throw new Error(
      "POLAR_ACCESS_TOKEN is not set. Create an organization access token " +
        "at polar.sh and put it in .env.local. See docs/human-setup-checklist.md.",
    );
  }
  const server =
    process.env.POLAR_SERVER === "sandbox" ? "sandbox" : "production";
  return { accessToken, server };
}

export function getPolarWebhookSecret(): string {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error(
      "POLAR_WEBHOOK_SECRET is not set. Copy it from the webhook endpoint " +
        "settings in the Polar dashboard into .env.local.",
    );
  }
  return secret;
}

/**
 * Shared secret protecting cron endpoints (/api/cron/*). Any long random
 * string; the scheduled workflow sends it as a Bearer token.
 */
export function hasCronSecret(): boolean {
  return (process.env.CRON_SECRET ?? "").length >= 16;
}

export function getCronSecret(): string {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "CRON_SECRET is not set (or too short). Put a long random string in " +
        ".env.local and the same value as a GitHub Actions secret. " +
        "See docs/human-setup-checklist.md.",
    );
  }
  return secret;
}

/**
 * Upstash Redis (REST): a SHARED store for rate limiting so limits hold
 * across serverless instances and restarts. When unset, the rate limiter
 * falls back to a per-process in-memory window (fine for a single node).
 */
export function hasRedisEnv(): boolean {
  return (
    (process.env.UPSTASH_REDIS_REST_URL ?? "").startsWith("https://") &&
    (process.env.UPSTASH_REDIS_REST_TOKEN ?? "").length >= 20
  );
}

export function getRedisEnv(): { url: string; token: string } {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error(
      "Upstash Redis is not configured. Set UPSTASH_REDIS_REST_URL and " +
        "UPSTASH_REDIS_REST_TOKEN in .env.local. See docs/human-setup-checklist.md.",
    );
  }
  return { url, token };
}

/**
 * Service-role key: server-only, bypasses RLS. Needed for admin operations
 * (delete account, admin panel queries). Never expose with NEXT_PUBLIC_.
 */
export function hasServiceRoleEnv(): boolean {
  return (
    readSupabaseEnv().success &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").length >= 20
  );
}

export function getServiceRoleEnv(): { url: string; serviceRoleKey: string } {
  const { url } = getSupabaseEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey || serviceRoleKey.length < 20) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Copy it from Supabase Project " +
        "Settings, API Keys (service_role) into .env.local. " +
        "See docs/human-setup-checklist.md.",
    );
  }
  return { url, serviceRoleKey };
}
