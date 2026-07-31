import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { appConfig } from "@/config/app.config";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/get-user-plan";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AvatarForm,
  ChangeEmailForm,
  ChangePasswordForm,
  DeleteAccountSection,
  ProfileNameForm,
} from "./account-forms";
import { TwoFactorSection } from "./two-factor";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "settings" });
  return { title: t("title") };
}

export default async function SettingsPage() {
  const t = await getTranslations("settings");
  const tPricing = await getTranslations("pricing");

  let email: string | null = null;
  let fullName = "";
  let avatarUrl: string | null = null;
  let identityProviders: string[] = [];

  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    email = user?.email ?? null;
    identityProviders = [
      ...new Set(user?.identities?.map((i) => i.provider) ?? []),
    ];

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("user_id", user.id)
        .maybeSingle();
      fullName = profile?.full_name ?? "";
      avatarUrl = profile?.avatar_url ?? null;
    }
  }

  const plan = await getUserPlan();

  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>{t("account")}</CardTitle>
          {email && <CardDescription dir="ltr">{email}</CardDescription>}
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {email && (
            <>
              <AvatarForm email={email} avatarUrl={avatarUrl} />
              <Separator />
            </>
          )}
          {email && <ProfileNameForm initialName={fullName} />}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{t("planLabel")}</p>
              <Badge variant="secondary" className="mt-1">
                {tPricing(`plans.${plan.id}.name`)}
              </Badge>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/pricing">{t("changePlan")}</Link>
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium">{t("languageLabel")}</p>
            <LocaleSwitcher />
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium">{t("signOutLabel")}</p>
            <SignOutButton />
          </div>
        </CardContent>
      </Card>

      {email && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>{t("security")}</CardTitle>
            <CardDescription>{t("securitySubtitle")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <ChangeEmailForm currentEmail={email} />
            {appConfig.auth.passwordEnabled && (
              <>
                <Separator />
                <ChangePasswordForm />
              </>
            )}
            {appConfig.auth.mfaEnabled && (
              <>
                <Separator />
                <TwoFactorSection />
              </>
            )}
            {identityProviders.length > 0 && (
              <>
                <Separator />
                <div>
                  <p className="text-sm font-medium">{t("linkedAccounts")}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {identityProviders.map((provider) => (
                      <Badge key={provider} variant="outline">
                        {provider}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {email && (
        <Card className="mt-6 border-destructive/40">
          <CardHeader>
            <CardTitle>{t("dangerZone")}</CardTitle>
          </CardHeader>
          <CardContent>
            <DeleteAccountSection />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
