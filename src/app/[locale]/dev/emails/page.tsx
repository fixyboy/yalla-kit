import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/config/app.config";
import {
  renderAuthEmailPreview,
  renderCreditsPurchasedEmail,
  renderPlanStatusEmail,
  renderReceiptEmail,
  renderSecurityNoticeEmail,
  renderWelcomeEmail,
} from "@/lib/email/templates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function DevEmailsPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const locale = (await getLocale()) as Locale;
  const [t, pricing, credits] = await Promise.all([
    getTranslations("emails.previewPage"),
    getTranslations("pricing"),
    getTranslations("credits"),
  ]);
  const proName = pricing("plans.pro.name");
  const starterName = credits("packs.starter.name");

  const [
    confirmation,
    magicLink,
    recovery,
    emailChange,
    welcome,
    planActivated,
    planCanceled,
    creditPurchase,
    security,
    receipt,
  ] = await Promise.all([
    renderAuthEmailPreview(locale, "confirmation"),
    renderAuthEmailPreview(locale, "magicLink"),
    renderAuthEmailPreview(locale, "recovery"),
    renderAuthEmailPreview(locale, "emailChange"),
    renderWelcomeEmail(locale),
    renderPlanStatusEmail({ locale, planName: proName, ended: false }),
    renderPlanStatusEmail({ locale, planName: proName, ended: true }),
    renderCreditsPurchasedEmail({
      locale,
      credits: 500,
      packName: starterName,
    }),
    renderSecurityNoticeEmail({ locale, action: "password" }),
    renderReceiptEmail({
      locale,
      item: proName,
      amount: "$190.00",
      reference: "YK-2026-0716",
    }),
  ]);

  const groups = [
    {
      title: t("authGroup"),
      items: [
        { label: t("confirmation"), email: confirmation },
        { label: t("magicLink"), email: magicLink },
        { label: t("recovery"), email: recovery },
        { label: t("emailChange"), email: emailChange },
      ],
    },
    {
      title: t("appGroup"),
      items: [
        { label: t("welcome"), email: welcome },
        { label: t("planActivated"), email: planActivated },
        { label: t("planCanceled"), email: planCanceled },
        { label: t("credits"), email: creditPurchase },
        { label: t("security"), email: security },
        { label: t("receipt"), email: receipt },
      ],
    },
  ];

  return (
    <main className="min-h-dvh bg-[linear-gradient(135deg,var(--muted)_0%,transparent_42%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="grid gap-6 border-b pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Badge variant="outline">{t("devBadge")}</Badge>
            <h1 className="mt-4 max-w-3xl text-4xl font-black tracking-[-0.04em] sm:text-6xl">
              {t("title")}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
              {t("intro")}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/dev/ui">{t("openUiGallery")}</Link>
          </Button>
        </header>

        {groups.map((group, groupIndex) => (
          <section key={group.title} className="py-10">
            <div className="mb-5 flex items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground">
                0{groupIndex + 1}
              </span>
              <h2 className="text-xl font-bold">{group.title}</h2>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid gap-6 xl:grid-cols-2">
              {group.items.map(({ label, email }) => (
                <article
                  key={label}
                  className="overflow-hidden rounded-3xl border bg-background shadow-sm"
                >
                  <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
                    <div>
                      <h3 className="font-bold">{label}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {email.subject}
                      </p>
                    </div>
                    <span className="size-2 rounded-full bg-amber-500" />
                  </div>
                  <iframe
                    title={label}
                    srcDoc={email.html}
                    loading="lazy"
                    sandbox=""
                    className="h-[680px] w-full bg-white"
                  />
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
