import { getTranslations } from "next-intl/server";
import { plans, configuredPaymentProviders } from "@/config/plans.config";
import { requireAdmin } from "@/lib/auth/require-admin";
import { hasServiceRoleEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { savePlanPresentation } from "./actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("plansTitle") };
}

export default async function AdminPlansPage() {
  await requireAdmin();
  const [t, pricingEn, pricingAr] = await Promise.all([
    getTranslations("admin"),
    getTranslations({ locale: "en", namespace: "pricing" }),
    getTranslations({ locale: "ar", namespace: "pricing" }),
  ]);

  if (!hasServiceRoleEnv()) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("plansTitle")}
        </h1>
        <Card className="mt-8 border-amber-500/40 bg-amber-500/5">
          <CardContent className="pt-6 text-sm leading-relaxed">
            {t("notConfigured")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient();
  const { data } = await admin.from("plan_presentations").select("*");
  const savedById = new Map((data ?? []).map((row) => [row.plan_id, row]));

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("plansTitle")}
        </h1>
        <p className="mt-2 text-muted-foreground">{t("plansSubtitle")}</p>
      </div>

      <div className="mt-8 flex flex-col gap-6">
        {plans.map((plan) => {
          const saved = savedById.get(plan.id);
          const nameEn = saved?.name_en ?? pricingEn(`plans.${plan.id}.name`);
          const nameAr = saved?.name_ar ?? pricingAr(`plans.${plan.id}.name`);
          const descriptionEn =
            saved?.description_en ??
            pricingEn(`plans.${plan.id}.description`);
          const descriptionAr =
            saved?.description_ar ??
            pricingAr(`plans.${plan.id}.description`);
          const featuresEn = (saved?.features_en ??
            pricingEn.raw(`plans.${plan.id}.features`)) as string[];
          const featuresAr = (saved?.features_ar ??
            pricingAr.raw(`plans.${plan.id}.features`)) as string[];

          return (
            <Card key={plan.id}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>{plan.id}</CardTitle>
                    <CardDescription className="mt-1">
                      {plan.monthlyPrice === null
                        ? t("planFreePrice")
                        : t("planStaticPrices", {
                            monthly: plan.monthlyPrice,
                            yearly: plan.yearlyPrice ?? 0,
                          })}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {configuredPaymentProviders.map((provider) => (
                      <Badge key={provider} variant="outline">
                        {provider}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form action={savePlanPresentation} className="space-y-6">
                  <input type="hidden" name="planId" value={plan.id} />

                  <div className="grid gap-6 lg:grid-cols-2">
                    <fieldset className="space-y-4" dir="ltr">
                      <legend className="text-sm font-semibold">
                        {t("planEnglish")}
                      </legend>
                      <div className="space-y-2">
                        <Label htmlFor={`${plan.id}-name-en`}>
                          {t("planName")}
                        </Label>
                        <Input
                          id={`${plan.id}-name-en`}
                          name="nameEn"
                          defaultValue={nameEn}
                          required
                          maxLength={80}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`${plan.id}-description-en`}>
                          {t("planDescription")}
                        </Label>
                        <Textarea
                          id={`${plan.id}-description-en`}
                          name="descriptionEn"
                          defaultValue={descriptionEn}
                          maxLength={240}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`${plan.id}-features-en`}>
                          {t("planFeatures")}
                        </Label>
                        <Textarea
                          id={`${plan.id}-features-en`}
                          name="featuresEn"
                          defaultValue={featuresEn.join("\n")}
                          rows={5}
                        />
                      </div>
                    </fieldset>

                    <fieldset className="space-y-4" dir="rtl">
                      <legend className="text-sm font-semibold">
                        {t("planArabic")}
                      </legend>
                      <div className="space-y-2">
                        <Label htmlFor={`${plan.id}-name-ar`}>
                          {t("planName")}
                        </Label>
                        <Input
                          id={`${plan.id}-name-ar`}
                          name="nameAr"
                          defaultValue={nameAr}
                          required
                          maxLength={80}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`${plan.id}-description-ar`}>
                          {t("planDescription")}
                        </Label>
                        <Textarea
                          id={`${plan.id}-description-ar`}
                          name="descriptionAr"
                          defaultValue={descriptionAr}
                          maxLength={240}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`${plan.id}-features-ar`}>
                          {t("planFeatures")}
                        </Label>
                        <Textarea
                          id={`${plan.id}-features-ar`}
                          name="featuresAr"
                          defaultValue={featuresAr.join("\n")}
                          rows={5}
                        />
                      </div>
                    </fieldset>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
                    <div className="flex flex-wrap gap-5">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="highlighted"
                          defaultChecked={
                            saved ? saved.highlighted : plan.highlighted
                          }
                          className="size-4 accent-primary"
                        />
                        {t("planHighlighted")}
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="hidden"
                          defaultChecked={saved?.hidden ?? false}
                          className="size-4 accent-primary"
                        />
                        {t("planHidden")}
                      </label>
                    </div>
                    <Button type="submit">{t("savePlanPresentation")}</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
