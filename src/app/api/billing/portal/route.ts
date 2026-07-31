import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv, getAppUrl } from "@/lib/env";
import { IMPERSONATION_COOKIE } from "@/lib/auth/impersonation";
import { appConfig } from "@/config/app.config";
import { getPaymentProvider, type PaymentProviderId } from "@/lib/payments";

const bodySchema = z.object({ locale: z.string().optional() });

/**
 * Opens the provider's customer portal for the signed-in user's most
 * recent subscription (read under RLS: users only see their own rows).
 */
export async function POST(request: Request) {
  if (!hasSupabaseEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  // The billing portal can cancel plans and change cards; not while
  // impersonating.
  if ((await cookies()).get(IMPERSONATION_COOKIE)) {
    return NextResponse.json({ error: "impersonating" }, { status: 403 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  const locale = (appConfig.i18n.locales as readonly string[]).includes(
    parsed.success ? (parsed.data.locale ?? "") : "",
  )
    ? parsed.data!.locale
    : appConfig.i18n.defaultLocale;

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("provider, customer_id")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription) {
    return NextResponse.json({ error: "no-subscription" }, { status: 404 });
  }

  try {
    const provider = getPaymentProvider(
      subscription.provider as PaymentProviderId,
    );
    const url = await provider.createPortalUrl({
      customerId: subscription.customer_id,
      returnUrl: `${getAppUrl()}/${locale}/app/billing`,
    });
    return NextResponse.json({ url });
  } catch (error) {
    console.error("portal failed", error);
    return NextResponse.json({ error: "portal-failed" }, { status: 500 });
  }
}
