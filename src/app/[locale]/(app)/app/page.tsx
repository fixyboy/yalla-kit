import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/get-user-plan";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function DashboardPage() {
  const t = await getTranslations("app");
  const tPricing = await getTranslations("pricing");

  let email: string | null = null;
  const configured = hasSupabaseEnv();

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    email = user?.email ?? null;
  }

  const plan = await getUserPlan();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          {configured && (
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/app/settings">{t("settingsLink")}</Link>
              </Button>
              <SignOutButton />
            </div>
          )}
        </div>

        {!configured ? (
          <Card className="mt-8 border-amber-500/40 bg-amber-500/5">
            <CardContent className="text-sm leading-relaxed">
              {t("setupNotice")}
            </CardContent>
          </Card>
        ) : (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>{t("welcome")} 👋</CardTitle>
              {email && (
                <CardDescription>{t("signedInAs", { email })}</CardDescription>
              )}
            </CardHeader>
            <CardContent className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground">{t("planLabel")}:</span>
              <Badge variant="secondary">
                {tPricing(`plans.${plan.id}.name`)}
              </Badge>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
