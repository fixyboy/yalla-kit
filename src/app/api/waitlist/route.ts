import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { waitlistSchema } from "@/lib/validations";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { notifyOwner } from "@/lib/email/notify-owner";

export async function POST(request: Request) {
  // 5 signups per IP per 10 minutes is plenty for humans, hostile to bots.
  if (!(await rateLimit(clientKey(request, "waitlist"), 5, 10 * 60_000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = waitlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  if (!hasSupabaseEnv()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const { error } = await supabase.from("waitlist").insert({
    email: parsed.data.email,
    name: parsed.data.name || null,
    twitter_account: parsed.data.twitterAccount || null,
  });

  // Unique violation = already on the list. Treat as success - don't
  // leak which emails are registered.
  if (error && error.code !== "23505") {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }

  if (!error) {
    void notifyOwner({
      subject: "New waitlist signup",
      lines: [
        ["Email", parsed.data.email],
        ["Name", parsed.data.name || "(not given)"],
        ["Social account", parsed.data.twitterAccount || "(not given)"],
      ],
    });
  }

  return NextResponse.json({ ok: true });
}
