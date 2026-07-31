import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv, getAppUrl } from "@/lib/env";
import { IMPERSONATION_COOKIE } from "@/lib/auth/impersonation";
import { appConfig } from "@/config/app.config";
import { getCreditPack, creditPacks } from "@/config/credits.config";
import { resolveCreditsProvider } from "@/lib/payments";

const bodySchema = z.object({
  packId: z.enum(creditPacks.map((p) => p.id) as [string, ...string[]]),
  provider: z.enum(["stripe", "polar"]).optional(),
  locale: z.string().optional(),
});

/** Starts a credit pack checkout for the signed-in user and returns the provider URL. */
export async function POST(request: Request) {
  if (!appConfig.features.credits) {
    return NextResponse.json({ error: "disabled" }, { status: 404 });
  }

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
  const { packId, provider: requested } = parsed.data;

  const locale = (appConfig.i18n.locales as readonly string[]).includes(
    parsed.data.locale ?? "",
  )
    ? parsed.data.locale
    : appConfig.i18n.defaultLocale;

  const pack = getCreditPack(packId);
  if (!pack) {
    return NextResponse.json({ error: "unknown-pack" }, { status: 400 });
  }

  const provider = resolveCreditsProvider(pack, requested);
  if (!provider) {
    return NextResponse.json({ error: "no-provider" }, { status: 503 });
  }

  const providerPriceId = pack.providerIds[provider.id];
  if (!providerPriceId) {
    return NextResponse.json({ error: "no-provider" }, { status: 503 });
  }

  const creditsUrl = `${getAppUrl()}/${locale}/app/credits`;

  try {
    const url = await provider.createCreditCheckoutUrl({
      userId: user.id,
      email: user.email,
      packId: pack.id,
      credits: pack.credits,
      providerPriceId,
      successUrl: `${creditsUrl}?status=success`,
      cancelUrl: `${creditsUrl}?status=canceled`,
    });
    return NextResponse.json({ url });
  } catch (error) {
    console.error("credits checkout failed", error);
    return NextResponse.json({ error: "checkout-failed" }, { status: 500 });
  }
}
