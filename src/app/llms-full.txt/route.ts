import { appConfig } from "@/config/app.config";
import { getDocMarkdown, listDocs } from "@/lib/docs";

export async function GET() {
  const sections = await Promise.all(
    appConfig.i18n.locales.map(async (locale) => {
      const docs = await listDocs(locale);
      const pages = docs.map((doc) => {
        const markdown = getDocMarkdown(locale, doc.slug) ?? "";
        return `# ${doc.title}\n\n${doc.description}\n\n${markdown.trim()}`;
      });
      return `# ${appConfig.i18n.localeNames[locale]}\n\n${pages.join("\n\n---\n\n")}`;
    }),
  );

  return new Response(`${sections.join("\n\n=====\n\n")}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
