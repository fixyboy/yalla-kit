import { NextResponse } from "next/server";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Health check + Supabase keep-alive.
 *
 * Free-tier Supabase projects are paused after 7 days without API activity.
 * This endpoint performs one real read through the anon key, so any uptime
 * pinger (GitHub Actions cron, UptimeRobot, cron-job.org) pointed here keeps
 * the project awake AND tells you the site is up. See docs/deployment.md.
 */
export async function GET() {
  if (!hasSupabaseEnv()) {
    return NextResponse.json({ ok: true, db: "not-configured" });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("keepalive")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (error) {
    // Keep the response opaque; details go to the server log only.
    console.error("health check failed:", error.message);
    return NextResponse.json({ ok: false, db: "error" }, { status: 503 });
  }

  return NextResponse.json({ ok: true, db: "reachable" });
}
