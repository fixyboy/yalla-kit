import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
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

export default async function PricingPage() {
  const t = await getTranslations("pricing");

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-20">
        <div className="text-center">
          <h1 className="text-balance text-4xl font-bold tracking-tight">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const features = t.raw(`plans.${plan.id}.features`) as string[];
            return (
              <Card
                key={plan.id}
                className={plan.highlighted ? "border-primary shadow-lg" : ""}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{t(`plans.${plan.id}.name`)}</CardTitle>
                    {plan.highlighted && <Badge>{t("popular")}</Badge>}
                  </div>
                  <CardDescription>
                    {t(`plans.${plan.id}.description`)}
                  </CardDescription>
                  <p className="pt-4 text-4xl font-bold">
                    {plan.monthlyPrice === null ? (
                      t("free")
                    ) : (
                      <>
                        ${plan.monthlyPrice}
                        <span className="text-sm font-normal text-muted-foreground">
                          {t("perMonth")}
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
                    variant={plan.highlighted ? "default" : "outline"}
                  >
                    <Link href="/sign-in">{t(`plans.${plan.id}.cta`)}</Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
