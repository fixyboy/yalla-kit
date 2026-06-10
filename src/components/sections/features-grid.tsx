import { getTranslations } from "next-intl/server";
import { Languages, KeyRound, Bot } from "lucide-react";

const featureIcons = {
  i18n: Languages,
  auth: KeyRound,
  agent: Bot,
} as const;

/**
 * Three-up feature cards. Copy lives in messages under `home.features`
 * (title + one {title, description} entry per key). To change the set of
 * features, edit the keys in both message files and the icon map here.
 */
export async function FeaturesGrid() {
  const t = await getTranslations("home.features");
  const features = Object.keys(featureIcons) as (keyof typeof featureIcons)[];

  return (
    <section className="mx-auto max-w-5xl px-6 py-24">
      <h2 className="text-center text-sm font-semibold uppercase tracking-widest text-foreground/50">
        {t("title")}
      </h2>
      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        {features.map((key) => {
          const Icon = featureIcons[key];
          return (
            <div
              key={key}
              className="rounded-2xl border border-foreground/10 p-6 text-start transition-colors hover:border-foreground/25"
            >
              <Icon className="size-6 text-primary" aria-hidden />
              <h3 className="mt-4 font-semibold">{t(`${key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/70">
                {t(`${key}.description`)}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
