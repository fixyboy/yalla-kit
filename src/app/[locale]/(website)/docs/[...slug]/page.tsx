import { notFound } from "next/navigation";
import { Fragment } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { appConfig, type Locale } from "@/config/app.config";
import {
  DOC_SLUG_PATTERN,
  getDocMeta,
  getDocSlugs,
  listDocs,
} from "@/lib/docs";
import {
  absoluteLocalizedUrl,
  pageMetadata,
} from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";
import { StructuredData } from "@/components/structured-data";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** Prerender every flat or nested documentation path in every locale. */
export function generateStaticParams() {
  const slugs = new Set(
    appConfig.i18n.locales.flatMap((locale) => getDocSlugs(locale)),
  );
  return [...slugs].map((slug) => ({ slug: slug.split("/") }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  const { locale, slug: segments } = await params;
  const slug = segments.join("/");
  const meta = await getDocMeta(locale as Locale, slug);
  if (!meta) return {};
  return pageMetadata({
    locale,
    path: `/docs/${slug}`,
    title: meta.title,
    description: meta.description,
  });
}

export default async function DocPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  const { locale, slug: segments } = await params;
  const slug = segments.join("/");
  const t = await getTranslations("docs");

  const meta = await getDocMeta(locale as Locale, slug);
  if (!meta || !DOC_SLUG_PATTERN.test(slug)) notFound();

  const { default: Doc } = await import(
    `@/content/docs/${locale}/${slug}.mdx`
  );
  const docs = await listDocs(locale as Locale);
  const index = docs.findIndex((doc) => doc.slug === slug);
  const previous = index > 0 ? docs[index - 1] : null;
  const next = index >= 0 && index < docs.length - 1 ? docs[index + 1] : null;
  const articleUrl = absoluteLocalizedUrl(locale, `/docs/${slug}`);

  return (
    <div className="flex min-h-dvh flex-col">
      <StructuredData
        data={[
          {
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: meta.title,
            description: meta.description,
            url: articleUrl,
            inLanguage: locale,
            publisher: { "@type": "Organization", name: appConfig.name },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: t("title"),
                item: absoluteLocalizedUrl(locale, "/docs"),
              },
              {
                "@type": "ListItem",
                position: 2,
                name: meta.title,
                item: articleUrl,
              },
            ],
          },
        ]}
      />
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/docs">{t("title")}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {segments.slice(0, -1).map((segment) => (
              <Fragment key={segment}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{segment.replaceAll("-", " ")}</BreadcrumbPage>
                </BreadcrumbItem>
              </Fragment>
            ))}
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{meta.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <header className="mt-6">
          <h1 className="text-balance text-4xl font-bold tracking-tight">
            {meta.title}
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            {meta.description}
          </p>
        </header>
        <article className="prose prose-neutral dark:prose-invert mt-10 max-w-none scroll-mt-24 [&_h2]:scroll-mt-24 [&_h3]:scroll-mt-24">
          <Doc />
        </article>
        {(previous || next) && (
          <div className="mt-12 flex items-center justify-between border-t border-foreground/10 pt-6 text-sm">
            {previous ? (
              <Link
                href={`/docs/${previous.slug}`}
                className="text-start text-muted-foreground hover:text-foreground"
              >
                {previous.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/docs/${next.slug}`}
                className="text-end text-muted-foreground hover:text-foreground"
              >
                {next.title}
              </Link>
            ) : (
              <span />
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
