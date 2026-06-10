import { getTranslations } from "next-intl/server";
import { WaitlistForm } from "@/components/waitlist-form";
import { BorderBeam } from "@/components/ui/border-beam";

/**
 * Closing call-to-action card with the waitlist form. Copy lives in messages
 * under `waitlist` (title, subtitle, plus the form's own strings).
 */
export async function Cta() {
  const t = await getTranslations("waitlist");

  return (
    <section className="border-t border-foreground/10">
      <div className="mx-auto max-w-5xl px-6 py-24">
        <div className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-muted/30 px-6 py-16 text-center">
          <BorderBeam
            size={120}
            duration={8}
            colorFrom="var(--primary)"
            colorTo="transparent"
          />
          <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>
          <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
          <WaitlistForm />
        </div>
      </div>
    </section>
  );
}
