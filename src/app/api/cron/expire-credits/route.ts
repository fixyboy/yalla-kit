import { NextResponse } from "next/server";
import { getCronSecret, hasCronSecret, hasDatabaseEnv } from "@/lib/env";
import { expireCredits } from "@/lib/credits/expire-credits";

/**
 * Cron endpoint: expires credit grants whose expires_at has passed (see
 * src/lib/credits/expire-credits.ts). Auth is a shared secret bearer
 * token (CRON_SECRET) instead of a user session, because the caller is
 * a scheduled job, not a signed-in user. Scheduled by
 * .github/workflows/cron.yml; trigger manually with:
 *   curl -X POST -H "Authorization: Bearer $CRON_SECRET" $APP_URL/api/cron/expire-credits
 */
export async function POST(request: Request) {
  if (!hasCronSecret()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${getCronSecret()}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!hasDatabaseEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  try {
    const result = await expireCredits();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("expire-credits cron failed:", error);
    return NextResponse.json({ error: "cron-failed" }, { status: 500 });
  }
}
