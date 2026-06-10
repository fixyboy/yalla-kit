import { getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage() {
  const t = await getTranslations("auth");

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("signInTitle")}
          </h1>
          <p className="mt-2 text-sm text-foreground/70">
            {t("signInSubtitle")}
          </p>
          <SignInForm />
        </div>
      </main>
    </div>
  );
}
