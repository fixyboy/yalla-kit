import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import { contactSchema } from "@/lib/validations";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { notifyOwner } from "@/lib/email/notify-owner";

export async function POST(request: Request) {
  // 5 messages per IP per 10 minutes; contacts has a 5000 char body, so
  // unthrottled it is a free-tier quota amplifier for spammers.
  if (!(await rateLimit(clientKey(request, "contact"), 5, 10 * 60_000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  if (!hasSupabaseEnv()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const { error } = await supabase.from("contacts").insert(parsed.data);

  if (error) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }

  // Reply-to is the visitor, so the owner can answer with one click.
  void notifyOwner({
    subject: `New message from ${parsed.data.name}`,
    lines: [
      ["Name", parsed.data.name],
      ["Email", parsed.data.email],
      ["Message", parsed.data.message],
    ],
    replyTo: parsed.data.email,
  });

  return NextResponse.json({ ok: true });
}
