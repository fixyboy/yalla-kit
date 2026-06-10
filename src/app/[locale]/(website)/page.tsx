import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { WaitlistForm } from "@/components/waitlist-form";

export default async function HomePage() {
  const t = await getTranslations("home");
  const tWaitlist = await getTranslations("waitlist");

  const features = ["i18n", "auth", "agent"] as const;

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-6 py-24 text-center">
          <h1 className="mx-auto max-w-3xl text-balance text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            {t("heroTitle")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-foreground/70">
            {t("heroSubtitle")}
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link
              href="/sign-in"
              className="rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-85"
            >
              {t("cta")}
            </Link>
            <Link
              href="/pricing"
              className="rounded-full border border-foreground/20 px-6 py-3 text-sm font-semibold transition-colors hover:border-foreground/50"
            >
              {t("secondaryCta")}
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 pb-24">
          <h2 className="text-center text-sm font-semibold uppercase tracking-widest text-foreground/50">
            {t("features.title")}
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {features.map((key) => (
              <div
                key={key}
                className="rounded-2xl border border-foreground/10 p-6 text-start"
              >
                <h3 className="font-semibold">{t(`features.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                  {t(`features.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </section>
        <section className="border-t border-foreground/10">
          <div className="mx-auto max-w-5xl px-6 py-20 text-center">
            <h2 className="text-2xl font-bold tracking-tight">
              {tWaitlist("title")}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {tWaitlist("subtitle")}
            </p>
            <WaitlistForm />
          </div>
        </section>
      </main>

      <footer className="border-t border-foreground/10 py-8 text-center text-sm text-foreground/50">
        © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
