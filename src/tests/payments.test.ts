import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  defaultPlanId,
  findPlanByProviderId,
  type Plan,
} from "@/config/plans.config";
import { profiles, subscriptions, webhookEvents } from "@/db/schema";
import type { SubscriptionUpdate } from "@/lib/payments/types";

// The payments modules are server-only; neutralize the guard for tests.
vi.mock("server-only", () => ({}));

// ---------------------------------------------------------------------------
// In-memory fake of the drizzle call chains applySubscriptionUpdate uses.
// ---------------------------------------------------------------------------

const seenEvents = new Set<string>();
const subscriptionRows = new Map<string, Record<string, unknown>>();
const profilePlanUpdates: string[] = [];

const fakeDb = {
  insert(table: unknown) {
    return {
      values(vals: Record<string, unknown>) {
        if (table === webhookEvents) {
          return {
            onConflictDoNothing() {
              return {
                returning() {
                  const key = `${vals.provider}:${vals.eventId}`;
                  if (seenEvents.has(key)) return Promise.resolve([]);
                  seenEvents.add(key);
                  return Promise.resolve([{ id: key }]);
                },
              };
            },
          };
        }
        if (table === subscriptions) {
          return {
            onConflictDoUpdate() {
              subscriptionRows.set(
                `${vals.provider}:${vals.subscriptionId}`,
                vals,
              );
              return Promise.resolve();
            },
          };
        }
        throw new Error("unexpected insert");
      },
    };
  },
  select() {
    return {
      from() {
        return {
          where() {
            return { limit: () => Promise.resolve([]) };
          },
        };
      },
    };
  },
  update(table: unknown) {
    return {
      set(vals: Record<string, unknown>) {
        return {
          where() {
            if (table === profiles) {
              profilePlanUpdates.push(vals.planId as string);
            }
            return Promise.resolve();
          },
        };
      },
    };
  },
};

vi.mock("@/db", () => ({ getDb: () => fakeDb }));

const { applySubscriptionUpdate } = await import(
  "@/lib/payments/apply-subscription-update"
);

function makeUpdate(
  overrides: Partial<SubscriptionUpdate> = {},
): SubscriptionUpdate {
  return {
    provider: "stripe",
    eventId: "evt_1",
    eventType: "customer.subscription.updated",
    userId: "user_1",
    customerId: "cus_1",
    subscriptionId: "sub_1",
    priceId: "price_1",
    planId: "pro",
    status: "active",
    interval: "monthly",
    currentPeriodEnd: new Date("2026-08-01T00:00:00Z"),
    cancelAtPeriodEnd: false,
    ended: false,
    payload: {},
    ...overrides,
  };
}

beforeEach(() => {
  seenEvents.clear();
  subscriptionRows.clear();
  profilePlanUpdates.length = 0;
});

describe("applySubscriptionUpdate", () => {
  it("applies an active subscription and upgrades the plan", async () => {
    const result = await applySubscriptionUpdate(makeUpdate());
    expect(result).toBe("applied");
    expect(subscriptionRows.get("stripe:sub_1")).toMatchObject({
      planId: "pro",
      status: "active",
    });
    expect(profilePlanUpdates).toEqual(["pro"]);
  });

  it("is idempotent: the same event id is processed once", async () => {
    const first = await applySubscriptionUpdate(makeUpdate());
    const second = await applySubscriptionUpdate(makeUpdate());
    expect(first).toBe("applied");
    expect(second).toBe("duplicate");
    expect(profilePlanUpdates).toHaveLength(1);
  });

  it("downgrades to the default plan when the subscription ended", async () => {
    const result = await applySubscriptionUpdate(
      makeUpdate({
        eventId: "evt_2",
        eventType: "customer.subscription.deleted",
        status: "canceled",
        ended: true,
      }),
    );
    expect(result).toBe("applied");
    expect(profilePlanUpdates).toEqual([defaultPlanId]);
  });

  it("leaves the plan untouched for intermediate states", async () => {
    const result = await applySubscriptionUpdate(
      makeUpdate({ eventId: "evt_3", status: "past_due" }),
    );
    expect(result).toBe("applied");
    expect(profilePlanUpdates).toHaveLength(0);
  });

  it("cannot attribute an event with no user id and no prior row", async () => {
    const result = await applySubscriptionUpdate(
      makeUpdate({ eventId: "evt_4", userId: null }),
    );
    expect(result).toBe("unattributed");
    expect(profilePlanUpdates).toHaveLength(0);
  });
});

describe("findPlanByProviderId", () => {
  const testPlans: Plan[] = [
    {
      id: "pro",
      monthlyPrice: 19,
      yearlyPrice: 190,
      quotas: { projects: 10, teamMembers: 5 },
      providerIds: {
        stripe: { monthly: "price_m", yearly: "price_y" },
        polar: { monthly: "prod_m" },
      },
    },
  ];

  it("maps a stripe price id to its plan and interval", () => {
    expect(findPlanByProviderId("stripe", "price_y", testPlans)).toMatchObject(
      { plan: { id: "pro" }, interval: "yearly" },
    );
  });

  it("maps a polar product id to its plan and interval", () => {
    expect(findPlanByProviderId("polar", "prod_m", testPlans)).toMatchObject({
      plan: { id: "pro" },
      interval: "monthly",
    });
  });

  it("returns null for unknown ids", () => {
    expect(findPlanByProviderId("stripe", "price_nope", testPlans)).toBeNull();
  });
});
