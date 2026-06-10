import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { TextEffect } from "@/components/ui/text-effect";
import { AnimatedGroup } from "@/components/ui/animated-group";

/**
 * Landing hero. Copy lives in messages under `home`
 * (heroTitle, heroSubtitle, cta, secondaryCta).
 */
export async function Hero() {
  const t = await getTranslations("home");

  return (
    <section className="mx-auto max-w-5xl px-6 py-24 text-center">
      <TextEffect
        as="h1"
        per="word"
        preset="fade-in-blur"
        className="mx-auto max-w-3xl text-balance text-4xl font-bold leading-tight tracking-tight sm:text-6xl"
      >
        {t("heroTitle")}
      </TextEffect>
      <TextEffect
        as="p"
        per="line"
        preset="fade-in-blur"
        delay={0.4}
        className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-foreground/70"
      >
        {t("heroSubtitle")}
      </TextEffect>
      <AnimatedGroup
        preset="blur-slide"
        className="mt-10 flex items-center justify-center gap-4"
      >
        <Button asChild size="lg" className="rounded-full">
          <Link href="/sign-in">{t("cta")}</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="rounded-full">
          <Link href="/pricing">{t("secondaryCta")}</Link>
        </Button>
      </AnimatedGroup>
    </section>
  );
}
