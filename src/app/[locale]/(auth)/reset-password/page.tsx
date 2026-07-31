import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { appConfig } from "@/config/app.config";
import { SiteHeader } from "@/components/site-header";
import { ResetPasswordForm } from "./reset-password-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("resetTitle") };
}

/**
 * The user lands here from the reset email via /auth/callback, which has
 * already exchanged the recovery code for a session. The form only needs
 * to set the new password on that session.
 */
export default async function ResetPasswordPage() {
  if (!appConfig.auth.passwordEnabled) {
    notFound();
  }

  const t = await getTranslations("auth");

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("resetTitle")}
          </h1>
          <p className="mt-2 text-sm text-foreground/70">
            {t("resetSubtitle")}
          </p>
          <ResetPasswordForm />
        </div>
      </main>
    </div>
  );
}
