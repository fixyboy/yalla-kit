import "server-only";

import { getTranslations } from "next-intl/server";
import { appConfig, type Locale } from "@/config/app.config";
import { getCreditPack } from "@/config/credits.config";
import { hasServiceRoleEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendMail } from "@/lib/email/send-mail";
import {
  renderCreditsPurchasedEmail,
  renderPlanStatusEmail,
} from "@/lib/email/templates";
import type { WebhookUpdate } from "@/lib/payments";

type Recipient = { email: string; locale: Locale };

async function getRecipient(userId: string): Promise<Recipient | null> {
  if (!hasServiceRoleEnv()) return null;

  const admin = createAdminClient();
  const [{ data: authUser }, { data: profile }] = await Promise.all([
    admin.auth.admin.getUserById(userId),
    admin
      .from("profiles")
      .select("locale")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  const email = authUser?.user?.email;
  if (!email) return null;

  const candidate = profile?.locale;
  const locale = (appConfig.i18n.locales as readonly string[]).includes(
    candidate ?? "",
  )
    ? (candidate as Locale)
    : appConfig.i18n.defaultLocale;
  return { email, locale };
}

function isSubscriptionNotice(update: Extract<WebhookUpdate, { kind: "subscription" }>): boolean {
  const { eventType, ended, status } = update.update;
  if (ended) return true;
  if (status !== "active" && status !== "trialing") return false;
  return (
    eventType.endsWith(".created") ||
    eventType.endsWith(".active")
  );
}

/**
 * Sends a best-effort customer notification after an applied webhook.
 * It never throws, so a mail outage cannot cause a provider retry.
 */
export async function sendPaymentNotification(
  parsed: WebhookUpdate,
): Promise<void> {
  try {
    const userId =
      parsed.kind === "subscription"
        ? parsed.update.userId
        : parsed.grant.userId;
    if (!userId) return;

    const recipient = await getRecipient(userId);
    if (!recipient) return;

    if (parsed.kind === "subscription") {
      if (!isSubscriptionNotice(parsed)) return;
      const planId = parsed.update.planId;
      if (!planId) return;
      const pricing = await getTranslations({
        locale: recipient.locale,
        namespace: "pricing",
      });
      const planName = pricing(`plans.${planId}.name`);
      const email = await renderPlanStatusEmail({
        locale: recipient.locale,
        planName,
        ended: parsed.update.ended,
      });
      await sendMail({ to: recipient.email, ...email });
      return;
    }

    const pack = parsed.grant.packId
      ? getCreditPack(parsed.grant.packId)
      : null;
    const creditMessages = await getTranslations({
      locale: recipient.locale,
      namespace: "credits",
    });
    const packName = pack
      ? creditMessages(`packs.${pack.id}.name`)
      : parsed.grant.creditType;
    const email = await renderCreditsPurchasedEmail({
      locale: recipient.locale,
      credits: parsed.grant.credits,
      packName,
    });
    await sendMail({ to: recipient.email, ...email });
  } catch (error) {
    console.error("[sendPaymentNotification] skipped:", error);
  }
}
