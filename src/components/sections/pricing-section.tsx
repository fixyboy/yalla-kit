"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { plans } from "@/config/plans.config";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PlanPresentationMap } from "@/lib/plans/presentation";

/**
 * Pricing cards with a monthly/annual toggle. Prices come from
 * src/config/plans.config.ts (monthlyPrice, yearlyPrice); all copy lives in
 * messages under `pricing`. Used on both the landing page and /pricing.
 */
export function PricingSection({
  showHeading = true,
  presentations = {},
}: {
  showHeading?: boolean;
  presentations?: PlanPresentationMap;
}) {
  const t = useTranslations("pricing");
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-24">
      {showHeading && (
        <div className="text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>
        </div>
      )}

      <div className="mt-10 flex items-center justify-center gap-3">
        <div
          role="group"
          className="flex rounded-full border border-foreground/15 p-1"
        >
          <button
            type="button"
            onClick={() => setPeriod("monthly")}
            aria-pressed={period === "monthly"}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              period === "monthly"
                ? "bg-foreground text-background"
                : "text-foreground/60 hover:text-foreground"
            )}
          >
            {t("monthly")}
          </button>
          <button
            type="button"
            onClick={() => setPeriod("yearly")}
            aria-pressed={period === "yearly"}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              period === "yearly"
                ? "bg-foreground text-background"
                : "text-foreground/60 hover:text-foreground"
            )}
          >
            {t("annual")}
          </button>
        </div>
        <Badge variant="secondary">{t("annualNote")}</Badge>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {plans.filter((plan) => !presentations[plan.id]?.hidden).map((plan) => {
          const presentation = presentations[plan.id];
          const features = presentation
            ? presentation.features
            : (t.raw(`plans.${plan.id}.features`) as string[]);
          const price =
            period === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
          const highlighted = presentation
            ? presentation.highlighted
            : plan.highlighted;
          return (
            <Card
              key={plan.id}
              className={highlighted ? "border-primary shadow-lg" : ""}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>
                    {presentation?.name || t(`plans.${plan.id}.name`)}
                  </CardTitle>
                  {highlighted && <Badge>{t("popular")}</Badge>}
                </div>
                <CardDescription>
                  {presentation?.description ||
                    t(`plans.${plan.id}.description`)}
                </CardDescription>
                <p className="pt-4 text-4xl font-bold">
                  {price === null ? (
                    t("free")
                  ) : (
                    <>
                      ${price}
                      <span className="text-sm font-normal text-muted-foreground">
                        {period === "monthly" ? t("perMonth") : t("perYear")}
                      </span>
                    </>
                  )}
                </p>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="flex flex-col gap-2 text-sm">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <span aria-hidden className="text-primary">
                        ✓
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  asChild
                  className="w-full"
                  variant={highlighted ? "default" : "outline"}
                >
                  {/* Paid plans deep-link into billing; the proxy sends
                      signed-out visitors through sign-in first. */}
                  <Link
                    href={
                      price === null
                        ? "/sign-in"
                        : `/app/billing?plan=${plan.id}&interval=${period}`
                    }
                  >
                    {t(`plans.${plan.id}.cta`)}
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
