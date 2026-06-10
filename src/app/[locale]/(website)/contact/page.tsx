import { getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { ContactForm } from "./contact-form";

export default async function ContactPage() {
  const t = await getTranslations("contact");

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl flex-1 px-6 py-20">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
        <ContactForm />
      </main>
    </div>
  );
}
