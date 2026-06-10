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
