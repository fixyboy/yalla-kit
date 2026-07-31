import { appConfig } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";
import { listDocs } from "@/lib/docs";

export async function GET() {
  const base = getAppUrl();
  const sections = await Promise.all(
    appConfig.i18n.locales.map(async (locale) => {
      const docs = await listDocs(locale);
      const links = docs.map(
        (doc) =>
          `- [${doc.title}](${base}/${locale}/docs/${doc.slug}): ${doc.description}`,
      );
      return `## ${appConfig.i18n.localeNames[locale]}\n\n${links.join("\n")}`;
    }),
  );

  const body = [
    `# ${appConfig.name}`,
    "",
    `> ${appConfig.description}`,
    "",
    `Full documentation text: ${base}/llms-full.txt`,
    "",
    ...sections,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
