import type {
  BillingInterval,
  PaymentProviderId,
  PlanId,
} from "@/config/plans.config";

export type { PaymentProviderId } from "@/config/plans.config";

export interface CheckoutParams {
  userId: string;
  email: string;
  planId: PlanId;
  interval: BillingInterval;
  successUrl: string;
  cancelUrl: string;
}

export interface PortalParams {
  /** The PROVIDER's customer id (from the subscriptions table). */
  customerId: string;
  returnUrl: string;
}

export interface CreditCheckoutParams {
  userId: string;
  email: string;
  packId: string;
  credits: number;
  /** The provider's ONE-TIME price/product id for this pack. */
  providerPriceId: string;
  successUrl: string;
  cancelUrl: string;
}

/**
 * One normalized subscription change, provider-agnostic. Webhook routes
 * produce this; apply-subscription-update.ts consumes it.
 */
export interface SubscriptionUpdate {
  provider: PaymentProviderId;
  /** The provider's event id: the idempotency key. */
  eventId: string;
  /** The provider's raw event type, kept for the log. */
  eventType: string;
  /** Our auth user id, when the event carries it (metadata/external id). */
  userId: string | null;
  customerId: string;
  subscriptionId: string;
  priceId: string | null;
  planId: PlanId | null;
  status: string;
  interval: BillingInterval | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  /** True when the subscription no longer grants access (downgrade now). */
  ended: boolean;
  /** Raw provider payload, stored in webhook_events for debugging. */
  payload: unknown;
}

/**
 * One normalized credit grant, provider-agnostic. Webhook routes produce
 * this from a one-time payment event; apply-credit-grant.ts consumes it.
 */
export interface CreditGrant {
  provider: PaymentProviderId;
  /** The provider's event id: the idempotency key. */
  eventId: string;
  /** The provider's raw event type, kept for the log. */
  eventType: string;
  /** Our auth user id, when the event carries it (metadata/external id). */
  userId: string | null;
  packId: string | null;
  credits: number;
  creditType: string;
  /** Provider payment id, unique-constrained on the ledger for idempotency. */
  paymentId: string;
  /** Raw provider payload, stored in webhook_events for debugging. */
  payload: unknown;
}

/**
 * A parsed webhook event, tagged by kind so a single event stream can carry
 * both subscription lifecycle updates and one-time credit purchases.
 */
export type WebhookUpdate =
  | { kind: "subscription"; update: SubscriptionUpdate }
  | { kind: "credits"; grant: CreditGrant };

export interface PaymentProvider {
  id: PaymentProviderId;
  createCheckoutUrl(params: CheckoutParams): Promise<string>;
  createPortalUrl(params: PortalParams): Promise<string>;
  createCreditCheckoutUrl(params: CreditCheckoutParams): Promise<string>;
  /**
   * Verify the signature and normalize the event. Throws on an invalid
   * signature; returns null for event types the kit does not care about.
   */
  parseWebhook(body: string, headers: Headers): Promise<WebhookUpdate | null>;
}
