"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LifetimeRedemptionState } from "@/lib/lifetime/types";
import { redeemLifetimeCode } from "./actions";

const initialState: LifetimeRedemptionState = {
  result: "idle",
  planId: null,
};

export function LifetimeRedeemClient() {
  const t = useTranslations("lifetime");
  const tPricing = useTranslations("pricing");
  const [state, action, pending] = useActionState(
    redeemLifetimeCode,
    initialState,
  );
  const success = state.result === "redeemed";

  return (
    <div className="mt-8">
      {state.result !== "idle" && (
        <Alert
          className={
            success
              ? "mb-6 border-emerald-500/40 bg-emerald-500/5"
              : "mb-6 border-amber-500/40 bg-amber-500/5"
          }
        >
          <AlertTitle>
            {success ? t("successTitle") : t("resultTitle")}
          </AlertTitle>
          <AlertDescription>
            {t(`results.${state.result}`)}
            {success && state.planId
              ? ` ${t("successPlan", {
                  plan: tPricing(`plans.${state.planId}.name`),
                })}`
              : null}
          </AlertDescription>
        </Alert>
      )}

      <form action={action} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="lifetimeCode">{t("codeLabel")}</Label>
          <Input
            id="lifetimeCode"
            name="code"
            placeholder="YALLA-XXXXXXXXXXXX"
            dir="ltr"
            className="uppercase"
            autoComplete="off"
            minLength={3}
            maxLength={80}
            required
          />
          <p className="text-sm text-muted-foreground">{t("codeHint")}</p>
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? t("redeeming") : t("redeemButton")}
        </Button>
      </form>
    </div>
  );
}
