import { getTranslations } from "next-intl/server";
import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.terms" });
  return pageMetadata({
    locale,
    path: "/terms",
    title: t("title"),
    description: t("intro"),
  });
}

export default function TermsPage() {
  return <LegalPage namespace="terms" />;
}
