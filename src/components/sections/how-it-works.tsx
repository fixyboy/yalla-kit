import { getTranslations } from "next-intl/server";

/**
 * Numbered steps section. Copy lives in messages under `sections.howItWorks`
 * (title, subtitle, steps array of {title, description}).
 */
export async function HowItWorks() {
  const t = await getTranslations("sections.howItWorks");
  const steps = t.raw("steps") as { title: string; description: string }[];

  return (
    <section className="border-t border-foreground/10">
      <div className="mx-auto max-w-5xl px-6 py-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>
          <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
        </div>
        <ol className="mt-12 grid gap-8 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="text-start">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {index + 1}
              </span>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
