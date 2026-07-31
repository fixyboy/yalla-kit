"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { trackEvent } from "@/lib/analytics";
import {
  plans,
  type BillingInterval,
  type PlanId,
} from "@/config/plans.config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PlanPresentationMap } from "@/lib/plans/presentation";

export interface SubscriptionSummary {
  provider: string;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export function BillingClient({
  currentPlanId,
  subscription,
  presentations,
}: {
  currentPlanId: PlanId;
  subscription: SubscriptionSummary | null;
  presentations: PlanPresentationMap;
}) {
  const t = useTranslations("billing");
  const tPricing = useTranslations("pricing");
  const locale = useLocale();
  const searchParams = useSearchParams();

  const status = searchParams.get("status");
  const preselectedInterval =
    searchParams.get("interval") === "yearly" ? "yearly" : "monthly";
  const [interval, setInterval] =
    useState<BillingInterval>(preselectedInterval);
  const [busy, setBusy] = useState<string | null>(null);

  async function startCheckout(planId: PlanId) {
    setBusy(planId);
    // Conversion signal: which plan/interval a signed-in user tried to buy.
    trackEvent("checkout_started", { plan: planId, interval });
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, interval, locale }),
      });
      if (res.status === 503) {
        toast.error(t("notConfigured"));
        return;
      }
      if (!res.ok) {
        toast.error(t("error"));
        return;
      }
      const { url } = await res.json();
      window.location.href = url;
    } finally {
      setBusy(null);
    }
  }

  async function openPortal() {
    setBusy("portal");
    try {
      const res = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      if (res.status === 404) {
        toast.error(t("noSubscription"));
        return;
      }
      if (!res.ok) {
        toast.error(t("error"));
        return;
      }
      const { url } = await res.json();
      window.location.href = url;
    } finally {
      setBusy(null);
    }
  }

  const periodEnd = subscription?.currentPeriodEnd
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
        new Date(subscription.currentPeriodEnd),
      )
    : null;

  return (
    <div className="mt-8 flex flex-col gap-6">
      {status === "success" && (
        <Alert>
          <AlertTitle>{t("successTitle")}</AlertTitle>
          <AlertDescription>{t("successBody")}</AlertDescription>
        </Alert>
      )}
      {status === "canceled" && (
        <Alert>
          <AlertTitle>{t("canceledTitle")}</AlertTitle>
          <AlertDescription>{t("canceledBody")}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("currentPlan")}</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {presentations[currentPlanId]?.name ||
                tPricing(`plans.${currentPlanId}.name`)}
            </Badge>
            {periodEnd && (
              <span>
                {subscription?.cancelAtPeriodEnd
                  ? t("endsOn", { date: periodEnd })
                  : t("renewsOn", { date: periodEnd })}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        {subscription && (
          <CardFooter>
            <Button
              variant="outline"
              onClick={openPortal}
              disabled={busy === "portal"}
            >
              {t("manage")}
            </Button>
          </CardFooter>
        )}
      </Card>

      <div>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight">
            {t("choosePlan")}
          </h2>
          <Tabs
            value={interval}
            onValueChange={(v) => setInterval(v as BillingInterval)}
          >
            <TabsList>
              <TabsTrigger value="monthly">{tPricing("monthly")}</TabsTrigger>
              <TabsTrigger value="yearly">{tPricing("annual")}</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {plans
            .filter(
              (plan) =>
                plan.monthlyPrice !== null &&
                !presentations[plan.id]?.hidden,
            )
            .map((plan) => {
              const presentation = presentations[plan.id];
              const price =
                interval === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
              const isCurrent = plan.id === currentPlanId;
              const highlighted = presentation
                ? presentation.highlighted
                : plan.highlighted;
              return (
                <Card
                  key={plan.id}
                  className={highlighted ? "border-primary" : ""}
                >
                  <CardHeader>
                    <CardTitle>
                      {presentation?.name ||
                        tPricing(`plans.${plan.id}.name`)}
                    </CardTitle>
                    <CardDescription>
                      {presentation?.description ||
                        tPricing(`plans.${plan.id}.description`)}
                    </CardDescription>
                    <p className="pt-2 text-3xl font-bold">
                      ${price}
                      <span className="text-sm font-normal text-muted-foreground">
                        {interval === "monthly"
                          ? tPricing("perMonth")
                          : tPricing("perYear")}
                      </span>
                    </p>
                  </CardHeader>
                  <CardContent>
                    <Button
                      className="w-full"
                      variant={highlighted ? "default" : "outline"}
                      disabled={isCurrent || busy !== null}
                      onClick={() => startCheckout(plan.id)}
                    >
                      {isCurrent
                        ? t("currentPlanButton")
                        : busy === plan.id
                          ? t("redirecting")
                          : t("selectPlan")}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
        </div>
      </div>
    </div>
  );
}
