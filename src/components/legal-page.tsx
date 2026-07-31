import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";
import { StructuredData } from "@/components/structured-data";
import { absoluteLocalizedUrl } from "@/lib/seo";

/**
 * Shared renderer for legal pages. Content lives in messages under
 * `legal.privacy` / `legal.terms` (title, updated, intro, sections array of
 * {title, body}). The shipped text is a TEMPLATE: the ship check reminds the
 * user to review it (ideally with a lawyer) before launch.
 */
export async function LegalPage({
  namespace,
}: {
  namespace: "privacy" | "terms" | "refund" | "cookies";
}) {
  const [t, locale] = await Promise.all([
    getTranslations(`legal.${namespace}`),
    getLocale(),
  ]);
  const sections = t.raw("sections") as { title: string; body: string }[];
  const path = `/${namespace}`;

  return (
    <div className="flex min-h-dvh flex-col">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: t("title"),
          description: t("intro"),
          url: absoluteLocalizedUrl(locale, path),
          inLanguage: locale,
          dateModified: "2026-07-16",
        }}
      />
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("updated")}</p>
        <p className="mt-6 leading-relaxed text-foreground/80">{t("intro")}</p>
        {sections.map((section) => (
          <section key={section.title} className="mt-8">
            <h2 className="text-xl font-semibold">{section.title}</h2>
            <p className="mt-2 leading-relaxed text-foreground/70">
              {section.body}
            </p>
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}
