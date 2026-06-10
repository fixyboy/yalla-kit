import { getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";

/**
 * Shared renderer for legal pages. Content lives in messages under
 * `legal.privacy` / `legal.terms` (title, updated, intro, sections array of
 * {title, body}). The shipped text is a TEMPLATE: the ship check reminds the
 * user to review it (ideally with a lawyer) before launch.
 */
export async function LegalPage({
  namespace,
}: {
  namespace: "privacy" | "terms";
}) {
  const t = await getTranslations(`legal.${namespace}`);
  const sections = t.raw("sections") as { title: string; body: string }[];

  return (
    <div className="flex min-h-dvh flex-col">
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
