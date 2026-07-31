import { getTranslations } from "next-intl/server";
import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.cookies" });
  return pageMetadata({
    locale,
    path: "/cookies",
    title: t("title"),
    description: t("intro"),
  });
}

export default function CookiesPage() {
  return <LegalPage namespace="cookies" />;
}
