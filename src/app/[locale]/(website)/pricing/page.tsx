import { getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { PricingSection, Footer } from "@/components/sections";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function PricingPage() {
  const t = await getTranslations("pricing");

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-6 pt-20 text-center">
          <h1 className="text-balance text-4xl font-bold tracking-tight">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>
        </div>
        <PricingSection showHeading={false} />
      </main>
      <Footer />
    </div>
  );
}
