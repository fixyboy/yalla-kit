import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { appConfig, type Locale } from "@/config/app.config";
import {
  getPostMeta,
  getPostSlugs,
  getPostTableOfContents,
  getRelatedPosts,
  SLUG_PATTERN,
} from "@/lib/blog";
import {
  absoluteLocalizedUrl,
  localizedAlternates,
} from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/sections";
import { StructuredData } from "@/components/structured-data";
import { BlogShare } from "@/components/blog-share";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Prerender every known post for every locale (Next.js MDX guide). */
export function generateStaticParams() {
  const slugs = new Set(
    appConfig.i18n.locales.flatMap((locale) => getPostSlugs(locale)),
  );
  return [...slugs].map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const meta = await getPostMeta(locale as Locale, slug);
  if (!meta) return {};
  const path = `/blog/${slug}`;
  return {
    title: meta.title,
    description: meta.description,
    authors: meta.author ? [{ name: meta.author }] : undefined,
    alternates: localizedAlternates(locale, path),
    openGraph: {
      type: "article",
      locale,
      url: path,
      title: meta.title,
      description: meta.description,
      publishedTime: meta.date,
      authors: meta.author ? [meta.author] : undefined,
      tags: meta.tags,
    },
    twitter: {
      card: "summary",
      title: meta.title,
      description: meta.description,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [t, meta, related] = await Promise.all([
    getTranslations("blog"),
    getPostMeta(locale as Locale, slug),
    getRelatedPosts(locale as Locale, slug),
  ]);
  if (!meta || !SLUG_PATTERN.test(slug)) notFound();

  const { default: Post } = await import(
    `@/content/blog/${locale}/${slug}.mdx`
  );

  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
  const toc = getPostTableOfContents(locale as Locale, slug);
  const articleUrl = absoluteLocalizedUrl(locale, `/blog/${slug}`);

  return (
    <div className="flex min-h-dvh flex-col">
      <StructuredData
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: meta.title,
            description: meta.description,
            datePublished: meta.date,
            author: meta.author
              ? { "@type": "Person", name: meta.author }
              : { "@type": "Organization", name: appConfig.name },
            publisher: { "@type": "Organization", name: appConfig.name },
            mainEntityOfPage: articleUrl,
            inLanguage: locale,
            keywords: meta.tags?.join(", "),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: t("title"),
                item: absoluteLocalizedUrl(locale, "/blog"),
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-16">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/blog">{t("title")}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{meta.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <header className="mt-8 max-w-3xl">
          <p className="text-sm text-muted-foreground">
            {dateFormat.format(new Date(meta.date))}
            {meta.author ? ` · ${meta.author}` : ""}
          </p>
          <h1 className="mt-2 text-balance text-4xl font-bold tracking-tight">
            {meta.title}
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            {meta.description}
          </p>
          <div className="mt-6">
            <BlogShare
              url={articleUrl}
              title={meta.title}
              shareLabel={t("share")}
              copyLabel={t("copyLink")}
              copiedLabel={t("copied")}
            />
          </div>
        </header>

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <article className="prose prose-neutral dark:prose-invert max-w-none [&_h2]:scroll-mt-24 [&_h3]:scroll-mt-24">
            <Post />
          </article>
          {toc.length > 0 && (
            <aside className="order-first lg:order-last">
              <nav className="rounded-xl border bg-muted/20 p-5 lg:sticky lg:top-8">
                <p className="text-sm font-semibold">{t("contents")}</p>
                <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {toc.map((item) => (
                    <li key={`${item.level}-${item.id}`} className={item.level === 3 ? "ps-4" : ""}>
                      <a href={`#${item.id}`} className="hover:text-foreground">
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </aside>
          )}
        </div>

        {related.length > 0 && (
          <section className="mt-16 border-t pt-10">
            <h2 className="text-2xl font-bold tracking-tight">
              {t("relatedPosts")}
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((post) => (
                <Link key={post.slug} href={`/blog/${post.slug}`}>
                  <Card className="h-full transition-colors hover:bg-muted/50">
                    <CardHeader>
                      <CardTitle className="text-lg">{post.title}</CardTitle>
                      <CardDescription>{post.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
