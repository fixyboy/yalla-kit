import { NextResponse } from "next/server";
import {
  getCronSecret,
  hasCronSecret,
  hasServiceRoleEnv,
} from "@/lib/env";
import { processBackgroundJobs } from "@/lib/jobs/runner";

export async function POST(request: Request) {
  if (!hasCronSecret() || !hasServiceRoleEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${getCronSecret()}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const result = await processBackgroundJobs(5);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("background jobs cron failed", error);
    return NextResponse.json({ error: "cron-failed" }, { status: 500 });
  }
}
