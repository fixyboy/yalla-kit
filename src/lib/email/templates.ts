import "server-only";

import { getTranslations } from "next-intl/server";
import { appConfig, type Locale } from "@/config/app.config";
import { getAppUrl } from "@/lib/env";
import {
  renderEmailDocument,
  type RenderedEmail,
} from "@/lib/email/template-shell";

export type AuthEmailKind =
  | "confirmation"
  | "magicLink"
  | "recovery"
  | "emailChange";

export async function renderWelcomeEmail(
  locale: Locale,
): Promise<RenderedEmail> {
  const t = await getTranslations({ locale, namespace: "emails.welcome" });
  return renderEmailDocument({
    locale,
    subject: t("subject", { appName: appConfig.name }),
    preview: t("preview", { appName: appConfig.name }),
    eyebrow: t("eyebrow"),
    title: t("greeting"),
    paragraphs: [t("body", { appName: appConfig.name })],
    cta: {
      label: t("cta"),
      url: `${getAppUrl()}/${locale}/app`,
    },
    note: t("closing", { appName: appConfig.name }),
  });
}

export async function renderPlanStatusEmail(options: {
  locale: Locale;
  planName: string;
  ended: boolean;
}): Promise<RenderedEmail> {
  const namespace = options.ended
    ? "emails.plan.canceled"
    : "emails.plan.activated";
  const t = await getTranslations({ locale: options.locale, namespace });
  const common = await getTranslations({
    locale: options.locale,
    namespace: "emails.common",
  });
  return renderEmailDocument({
    locale: options.locale,
    subject: t("subject", { planName: options.planName }),
    preview: t("preview", { planName: options.planName }),
    eyebrow: common("billingEyebrow"),
    title: t("title"),
    paragraphs: [t("body", { planName: options.planName })],
    details: [
      { label: common("planLabel"), value: options.planName },
      { label: common("statusLabel"), value: t("status") },
    ],
    cta: {
      label: common("billingCta"),
      url: `${getAppUrl()}/${options.locale}/app/billing`,
    },
    note: common("supportNote"),
  });
}

export async function renderCreditsPurchasedEmail(options: {
  locale: Locale;
  credits: number;
  packName: string;
}): Promise<RenderedEmail> {
  const t = await getTranslations({
    locale: options.locale,
    namespace: "emails.credits",
  });
  const common = await getTranslations({
    locale: options.locale,
    namespace: "emails.common",
  });
  return renderEmailDocument({
    locale: options.locale,
    subject: t("subject", { credits: options.credits }),
    preview: t("preview", { credits: options.credits }),
    eyebrow: t("eyebrow"),
    title: t("title"),
    paragraphs: [t("body")],
    details: [
      { label: t("packLabel"), value: options.packName },
      {
        label: t("creditsLabel"),
        value: new Intl.NumberFormat(options.locale).format(options.credits),
      },
    ],
    cta: {
      label: t("cta"),
      url: `${getAppUrl()}/${options.locale}/app/credits`,
    },
    note: common("supportNote"),
  });
}

export async function renderSecurityNoticeEmail(options: {
  locale: Locale;
  action: "email" | "password";
}): Promise<RenderedEmail> {
  const t = await getTranslations({
    locale: options.locale,
    namespace: `emails.security.${options.action}`,
  });
  const common = await getTranslations({
    locale: options.locale,
    namespace: "emails.common",
  });
  return renderEmailDocument({
    locale: options.locale,
    subject: t("subject"),
    preview: t("preview"),
    eyebrow: t("eyebrow"),
    title: t("title"),
    paragraphs: [t("body")],
    cta: {
      label: t("cta"),
      url: `${getAppUrl()}/${options.locale}/app/settings`,
    },
    note: common("securityNote"),
  });
}

export async function renderReceiptEmail(options: {
  locale: Locale;
  item: string;
  amount: string;
  reference: string;
}): Promise<RenderedEmail> {
  const t = await getTranslations({
    locale: options.locale,
    namespace: "emails.receipt",
  });
  const common = await getTranslations({
    locale: options.locale,
    namespace: "emails.common",
  });
  return renderEmailDocument({
    locale: options.locale,
    subject: t("subject", { appName: appConfig.name }),
    preview: t("preview", { amount: options.amount }),
    eyebrow: common("billingEyebrow"),
    title: t("title"),
    paragraphs: [t("body")],
    details: [
      { label: t("itemLabel"), value: options.item },
      { label: t("amountLabel"), value: options.amount },
      { label: t("referenceLabel"), value: options.reference },
    ],
    cta: {
      label: common("billingCta"),
      url: `${getAppUrl()}/${options.locale}/app/billing`,
    },
    note: t("providerNote"),
  });
}

/** Visual preview of the four templates configured in Supabase Auth. */
export async function renderAuthEmailPreview(
  locale: Locale,
  kind: AuthEmailKind,
): Promise<RenderedEmail> {
  const t = await getTranslations({
    locale,
    namespace: `emails.auth.${kind}`,
  });
  return renderEmailDocument({
    locale,
    subject: t("subject", { appName: appConfig.name }),
    preview: t("preview"),
    eyebrow: t("eyebrow"),
    title: t("title"),
    paragraphs: [t("body")],
    cta: { label: t("cta"), url: `${getAppUrl()}/auth/example` },
    note: t("note"),
  });
}
