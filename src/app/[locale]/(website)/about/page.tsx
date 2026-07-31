import { getLocale, getTranslations } from "next-intl/server";
import { appConfig } from "@/config/app.config";
import { absoluteLocalizedUrl, pageMetadata } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";
import { StructuredData } from "@/components/structured-data";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return pageMetadata({
    locale,
    path: "/about",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function AboutPage() {
  const [t, locale] = await Promise.all([
    getTranslations("about"),
    getLocale(),
  ]);
  const values = t.raw("values") as { title: string; description: string }[];

  return (
    <div className="flex min-h-dvh flex-col">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: t("title"),
          description: t("subtitle"),
          url: absoluteLocalizedUrl(locale, "/about"),
          inLanguage: locale,
          about: { "@type": "Organization", name: appConfig.name },
        }}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-6 py-20 text-center">
          <p className="text-sm font-semibold text-primary">{t("eyebrow")}</p>
          <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {t("subtitle")}
          </p>
        </section>

        <section className="border-y bg-muted/20">
          <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                {t("storyTitle")}
              </h2>
              <p className="mt-4 leading-7 text-muted-foreground">
                {t("storyBody")}
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                {t("promiseTitle")}
              </h2>
              <p className="mt-4 leading-7 text-muted-foreground">
                {t("promiseBody")}
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="text-center text-3xl font-bold tracking-tight">
            {t("valuesTitle")}
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {values.map((value) => (
              <Card key={value.title}>
                <CardHeader>
                  <CardTitle>{value.title}</CardTitle>
                  <CardDescription className="leading-6">
                    {value.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
