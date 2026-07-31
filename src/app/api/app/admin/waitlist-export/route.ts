import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";

function csvEscape(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/**
 * CSV export of the full waitlist. Auth: the RLS policy from migration
 * 0005 only returns rows to admins; everyone else gets an empty result,
 * and signed-out callers get 401 here.
 */
export async function GET() {
  if (!hasSupabaseEnv()) {
    return new Response("not configured", { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("unauthorized", { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("user_id", user.id)
    .maybeSingle();
  if (profile?.is_admin !== true) {
    return new Response("not found", { status: 404 });
  }

  const { data: entries, error } = await supabase
    .from("waitlist")
    .select("email, name, created_at")
    .order("created_at", { ascending: true });

  if (error) return new Response("query failed", { status: 500 });

  const lines = [
    "email,name,created_at",
    ...(entries ?? []).map((entry) =>
      [
        csvEscape(entry.email ?? ""),
        csvEscape(entry.name ?? ""),
        entry.created_at ?? "",
      ].join(","),
    ),
  ];

  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="waitlist.csv"',
    },
  });
}
