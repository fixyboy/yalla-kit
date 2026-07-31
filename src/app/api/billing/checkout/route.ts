import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv, getAppUrl } from "@/lib/env";
import { IMPERSONATION_COOKIE } from "@/lib/auth/impersonation";
import { appConfig } from "@/config/app.config";
import { getPlan, plans } from "@/config/plans.config";
import { resolveCheckoutProvider } from "@/lib/payments";

const bodySchema = z.object({
  planId: z.enum(plans.map((p) => p.id) as [string, ...string[]]),
  interval: z.enum(["monthly", "yearly"]),
  provider: z.enum(["stripe", "polar"]).optional(),
  locale: z.string().optional(),
});

/** Starts a checkout for the signed-in user and returns the provider URL. */
export async function POST(request: Request) {
  if (!hasSupabaseEnv()) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  // Impersonated sessions must not spend the target user's money.
  if ((await cookies()).get(IMPERSONATION_COOKIE)) {
    return NextResponse.json({ error: "impersonating" }, { status: 403 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid-body" }, { status: 400 });
  }
  const { planId, interval, provider: requested } = parsed.data;

  const locale = (appConfig.i18n.locales as readonly string[]).includes(
    parsed.data.locale ?? "",
  )
    ? parsed.data.locale
    : appConfig.i18n.defaultLocale;

  const plan = getPlan(planId);
  if (plan.monthlyPrice === null) {
    return NextResponse.json({ error: "plan-not-purchasable" }, { status: 400 });
  }

  const provider = resolveCheckoutProvider(plan, interval, requested);
  if (!provider) {
    return NextResponse.json({ error: "no-provider" }, { status: 503 });
  }

  const billingUrl = `${getAppUrl()}/${locale}/app/billing`;

  try {
    const url = await provider.createCheckoutUrl({
      userId: user.id,
      email: user.email,
      planId: plan.id,
      interval,
      successUrl: `${billingUrl}?status=success`,
      cancelUrl: `${billingUrl}?status=canceled`,
    });
    return NextResponse.json({ url });
  } catch (error) {
    console.error("checkout failed", error);
    return NextResponse.json({ error: "checkout-failed" }, { status: 500 });
  }
}
