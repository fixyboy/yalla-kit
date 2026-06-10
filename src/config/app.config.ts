/**
 * Single source of truth for app identity and locale setup.
 * Rebrand the entire kit by editing this file - nothing brand-related
 * should be hardcoded anywhere else.
 */
export const appConfig = {
  name: "Yalla Kit",
  tagline: "Launch your SaaS in Arabic and English",
  description:
    "An agent-first, Arabic-first SaaS boilerplate built on Next.js and Supabase.",

  i18n: {
    locales: ["ar", "en"] as const,
    defaultLocale: "ar" as const,
    rtlLocales: ["ar"] as const,
    /** Display names used by the locale switcher */
    localeNames: {
      ar: "العربية",
      en: "English",
    } as const,
  },
} as const;

export type Locale = (typeof appConfig.i18n.locales)[number];

export function isRtl(locale: string): boolean {
  return (appConfig.i18n.rtlLocales as readonly string[]).includes(locale);
}
