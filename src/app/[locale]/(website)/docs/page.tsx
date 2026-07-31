import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/config/app.config";
import { listDocs } from "@/lib/docs";
import { pageMetadata, absoluteLocalizedUrl } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";
import { DocsSearch } from "@/components/docs-search";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "docs" });
  return pageMetadata({
    locale,
    path: "/docs",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function DocsIndexPage() {
  const t = await getTranslations("docs");
  const locale = (await getLocale()) as Locale;
  const docs = await listDocs(locale);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("title"),
          description: t("subtitle"),
          url: absoluteLocalizedUrl(locale, "/docs"),
          inLanguage: locale,
        }}
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-16">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <a href="/llms.txt">{t("aiIndex")}</a>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <a href="/llms-full.txt">{t("aiFull")}</a>
          </Button>
        </div>

        {docs.length === 0 ? (
          <p className="mt-12 text-muted-foreground">{t("empty")}</p>
        ) : (
          <DocsSearch
            docs={docs}
            searchPlaceholder={t("searchPlaceholder")}
            noResults={t("noResults")}
          />
        )}
      </main>
      <Footer />
    </div>
  );
}
