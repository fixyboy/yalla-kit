import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/get-user-plan";
import { Skeleton } from "@/components/ui/skeleton";
import { BillingClient, type SubscriptionSummary } from "./billing-client";
import { getPlanPresentations } from "@/lib/plans/presentation-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "billing" });
  return { title: t("title") };
}

/**
 * Billing: current plan, upgrade/downgrade via checkout, and the provider
 * customer portal. The client part reads ?status=/?plan= search params, so
 * it renders inside Suspense (server shell pattern).
 */
export default async function BillingPage() {
  const locale = await getLocale();
  const [t, plan, presentations] = await Promise.all([
    getTranslations("billing"),
    getUserPlan(),
    getPlanPresentations(locale),
  ]);

  let subscription: SubscriptionSummary | null = null;
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      // RLS: users only ever see their own rows.
      const { data } = await supabase
        .from("subscriptions")
        .select("provider, status, current_period_end, cancel_at_period_end")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) {
        subscription = {
          provider: data.provider,
          status: data.status,
          currentPeriodEnd: data.current_period_end,
          cancelAtPeriodEnd: data.cancel_at_period_end,
        };
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      <Suspense
        fallback={
          <div className="mt-8 flex flex-col gap-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        }
      >
        <BillingClient
          currentPlanId={plan.id}
          subscription={subscription}
          presentations={presentations}
        />
      </Suspense>
    </div>
  );
}
