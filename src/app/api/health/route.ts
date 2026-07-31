import { NextResponse } from "next/server";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/**
 * Shallow mode is container liveness. The default performs one Supabase read,
 * which doubles as the free-project keepalive and an external readiness check.
 */
export async function GET(request: Request) {
  const shallow = new URL(request.url).searchParams.get("shallow") === "1";
  if (shallow || !hasSupabaseEnv()) {
    return NextResponse.json({ ok: true, status: "ok", db: "not-checked" });
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("keepalive").select("id").limit(1);
    if (error) {
      return NextResponse.json(
        { ok: false, status: "degraded", db: "unreachable" },
        { status: 503 },
      );
    }
    return NextResponse.json({ ok: true, status: "ok", db: "reachable" });
  } catch {
    return NextResponse.json(
      { ok: false, status: "degraded", db: "unreachable" },
      { status: 503 },
    );
  }
}
