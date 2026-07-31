import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/config/app.config";
import { listPosts } from "@/lib/blog";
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
  const t = await getTranslations({ locale, namespace: "blog" });
  return pageMetadata({
    locale,
    path: "/blog",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function BlogIndexPage() {
  const t = await getTranslations("blog");
  const locale = (await getLocale()) as Locale;
  const posts = await listPosts(locale);
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long" });

  return (
    <div className="flex min-h-dvh flex-col">
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: t("title"),
          description: t("subtitle"),
          url: absoluteLocalizedUrl(locale, "/blog"),
          inLanguage: locale,
        }}
      />
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>

        {posts.length === 0 ? (
          <p className="mt-12 text-muted-foreground">{t("empty")}</p>
        ) : (
          <div className="mt-10 flex flex-col gap-4">
            {posts.map((post) => (
              <Link key={post.slug} href={`/blog/${post.slug}`}>
                <Card className="transition-colors hover:bg-muted/50">
                  <CardHeader>
                    <p className="text-xs text-muted-foreground">
                      {dateFormat.format(new Date(post.date))}
                    </p>
                    <CardTitle className="text-xl">{post.title}</CardTitle>
                    <CardDescription>{post.description}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
