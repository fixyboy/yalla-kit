import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { appConfig } from "@/config/app.config";
import { SiteHeader } from "@/components/site-header";
import { ForgotPasswordForm } from "./forgot-password-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("forgotTitle") };
}

export default async function ForgotPasswordPage() {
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
            {t("forgotTitle")}
          </h1>
          <p className="mt-2 text-sm text-foreground/70">
            {t("forgotSubtitle")}
          </p>
          <ForgotPasswordForm />
        </div>
      </main>
    </div>
  );
}
