import { getTranslations } from "next-intl/server";
import { Check, X } from "lucide-react";

/**
 * Two-column comparison (life without the product vs with it). Copy lives in
 * messages under `sections.withWithout` (title, withoutTitle, withTitle,
 * without array, with array).
 */
export async function WithWithout() {
  const t = await getTranslations("sections.withWithout");
  const without = t.raw("without") as string[];
  const withItems = t.raw("with") as string[];

  return (
    <section className="border-t border-foreground/10">
      <div className="mx-auto max-w-5xl px-6 py-24">
        <h2 className="text-center text-3xl font-bold tracking-tight">
          {t("title")}
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-foreground/10 bg-muted/40 p-8">
            <h3 className="font-semibold text-foreground/60">
              {t("withoutTitle")}
            </h3>
            <ul className="mt-6 flex flex-col gap-4">
              {without.map((item) => (
                <li key={item} className="flex items-start gap-3 text-start">
                  <X
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                    aria-hidden
                  />
                  <span className="text-sm leading-relaxed text-foreground/70">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-8">
            <h3 className="font-semibold">{t("withTitle")}</h3>
            <ul className="mt-6 flex flex-col gap-4">
              {withItems.map((item) => (
                <li key={item} className="flex items-start gap-3 text-start">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="text-sm leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
