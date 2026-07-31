import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";
import { StructuredData } from "@/components/structured-data";
import { absoluteLocalizedUrl, pageMetadata } from "@/lib/seo";
import { ContactForm } from "./contact-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata({
    locale,
    path: "/contact",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function ContactPage() {
  const [t, locale] = await Promise.all([
    getTranslations("contact"),
    getLocale(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: t("title"),
          description: t("subtitle"),
          url: absoluteLocalizedUrl(locale, "/contact"),
          inLanguage: locale,
        }}
      />
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl flex-1 px-6 py-20">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
        <ContactForm />
      </main>
      <Footer />
    </div>
  );
}
