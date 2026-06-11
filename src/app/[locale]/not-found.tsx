import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

/**
 * Localized 404. Triggered by notFound() anywhere under [locale] and by
 * the [...rest] catch-all for URLs that match no route.
 */
export default async function NotFoundPage() {
  const t = await getTranslations("notFound");

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <p className="text-7xl font-bold tracking-tight text-foreground/15">
          404
        </p>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          {t("description")}
        </p>
        <Button asChild className="mt-8 rounded-full">
          <Link href="/">{t("backHome")}</Link>
        </Button>
      </main>
    </div>
  );
}
