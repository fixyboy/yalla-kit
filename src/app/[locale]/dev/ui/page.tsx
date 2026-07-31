import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GalleryClient } from "./gallery-client";

/**
 * Dev-only component gallery: the RTL and dark-mode verification harness.
 * Open /ar/dev/ui and /en/dev/ui after adding or changing ui components.
 * Returns 404 in production and is never listed in the sitemap.
 */
export default async function DevUiPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const t = await getTranslations("devGallery");

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("intro")}</p>
      <GalleryClient />
    </main>
  );
}
