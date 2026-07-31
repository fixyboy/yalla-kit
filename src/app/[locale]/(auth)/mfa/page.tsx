import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { Skeleton } from "@/components/ui/skeleton";
import { MfaForm } from "./mfa-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("mfaTitle") };
}

/**
 * Second-factor challenge. Users with 2FA enrolled land here after their
 * first factor (password, magic link, OAuth); the proxy also sends any
 * AAL1 session with a pending factor here before it can reach /app.
 * The form reads ?next= so it renders inside Suspense (shell pattern).
 */
export default async function MfaPage() {
  const t = await getTranslations("auth");

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("mfaTitle")}
          </h1>
          <p className="mt-2 text-sm text-foreground/70">{t("mfaSubtitle")}</p>
          <Suspense fallback={<Skeleton className="mt-8 h-24 w-full" />}>
            <MfaForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
