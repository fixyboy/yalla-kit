/**
 * Single source of truth for app identity and locale setup.
 * Rebrand the entire kit by editing this file - nothing brand-related
 * should be hardcoded anywhere else.
 */
/**
 * Brand color themes shipped in globals.css (the "Brand themes" section).
 * "neutral" is the base palette; every other value maps to a
 * `.theme-<name>` class applied on <html>. Preview them all on /dev/ui.
 */
export const themes = [
  "neutral",
  "ocean",
  "emerald",
  "violet",
  "sunset",
  "rose",
  "gold",
] as const;

export type ThemeName = (typeof themes)[number];

export const appConfig = {
  name: "Yalla Kit",
  tagline: "From idea to a live app, built entirely with AI",
  description:
    "The first Arabic-first AI boilerplate that takes you from idea to a live app on your own domain. For founders and idea owners, not programmers.",

  /**
   * Active brand theme. Change it here (or let /yalla ask during
   * onboarding) and the whole app recolors: buttons, links, sidebar,
   * charts, focus rings, in both light and dark mode.
   */
  theme: "neutral" as ThemeName,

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

  contact: {
    /**
     * Business WhatsApp number in international format, digits only
     * (e.g. "966512345678"). Empty string = the floating WhatsApp button
     * is hidden. This is public contact info, not a secret.
     */
    whatsapp: "" as string,
  },

  auth: {
    /**
     * Show "Continue with Google" on the sign-in page. Flip to true only
     * after Google OAuth is configured in Supabase
     * (docs/human-setup-checklist.md §5).
     */
    googleEnabled: false as boolean,
    /**
     * Show "Continue with GitHub" on the sign-in page. Flip to true only
     * after GitHub OAuth is configured in Supabase
     * (docs/human-setup-checklist.md §5).
     */
    githubEnabled: false as boolean,
    /**
     * Offer email + password sign-up and sign-in next to the magic link.
     * Works out of the box with Supabase Auth; no external setup needed.
     */
    passwordEnabled: true as boolean,
    /**
     * Offer optional two-factor authentication (authenticator app / TOTP)
     * in account settings. Works out of the box with Supabase Auth; users
     * who never enroll are completely unaffected. Flip to false to hide
     * the feature. Locked-out users: admins reset 2FA from the admin panel.
     */
    mfaEnabled: true as boolean,
  },

  features: {
    /**
     * Credits ledger (migration 0008 + credit_transactions schema).
     * Enabled in the parity build so balances, history, and founder
     * adjustments are available even before paid packs are configured.
     */
    credits: true as boolean,
  },
} as const;

export type Locale = (typeof appConfig.i18n.locales)[number];

export function isRtl(locale: string): boolean {
  return (appConfig.i18n.rtlLocales as readonly string[]).includes(locale);
}
