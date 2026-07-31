import { getLocale, getTranslations } from "next-intl/server";
import { absoluteLocalizedUrl, pageMetadata } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";
import { StructuredData } from "@/components/structured-data";
import { WaitlistForm } from "@/components/waitlist-form";
import { Card, CardContent } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "waitlistPage" });
  return pageMetadata({
    locale,
    path: "/waitlist",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function WaitlistPage() {
  const [t, locale] = await Promise.all([
    getTranslations("waitlistPage"),
    getLocale(),
  ]);
  const benefits = t.raw("benefits") as string[];

  return (
    <div className="flex min-h-dvh flex-col">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: t("title"),
          description: t("subtitle"),
          url: absoluteLocalizedUrl(locale, "/waitlist"),
          inLanguage: locale,
        }}
      />
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_26rem]">
        <div>
          <p className="text-sm font-semibold text-primary">{t("eyebrow")}</p>
          <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {t("subtitle")}
          </p>
          <ul className="mt-8 space-y-3 text-sm">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex gap-3">
                <span aria-hidden className="text-primary">✓</span>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-xl font-semibold">{t("formTitle")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("formSubtitle")}
            </p>
            <WaitlistForm expanded />
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
