import { describe, expect, it } from "vitest";
import {
  configuredPaymentProviders,
  plans,
  defaultPlanId,
  getPlan,
} from "@/config/plans.config";
import en from "../../messages/en.json";
import ar from "../../messages/ar.json";

describe("plans config", () => {
  it("keeps the requested provider boundary at Stripe and Polar", () => {
    expect(configuredPaymentProviders).toEqual(["stripe", "polar"]);
  });

  it("plan ids are unique", () => {
    const ids = plans.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("defaultPlanId exists", () => {
    expect(plans.some((p) => p.id === defaultPlanId)).toBe(true);
  });

  it("getPlan falls back to the default plan for unknown ids", () => {
    expect(getPlan("does-not-exist").id).toBe(defaultPlanId);
  });

  it("every plan has bilingual pricing copy (name, description, features, cta)", () => {
    for (const plan of plans) {
      for (const [label, messages] of [
        ["en", en],
        ["ar", ar],
      ] as const) {
        const copy = messages.pricing.plans[plan.id];
        expect(copy, `${label}: pricing.plans.${plan.id}`).toBeTruthy();
        expect(copy.name, `${label}: ${plan.id}.name`).toBeTruthy();
        expect(copy.description, `${label}: ${plan.id}.description`).toBeTruthy();
        expect(copy.cta, `${label}: ${plan.id}.cta`).toBeTruthy();
        expect(
          Array.isArray(copy.features) && copy.features.length > 0,
          `${label}: ${plan.id}.features must be a non-empty array`,
        ).toBe(true);
      }
    }
  });

  it("paid plans have positive prices", () => {
    for (const plan of plans) {
      if (plan.monthlyPrice !== null) {
        expect(plan.monthlyPrice).toBeGreaterThan(0);
      }
      if (plan.yearlyPrice !== null) {
        expect(plan.yearlyPrice).toBeGreaterThan(0);
      }
    }
  });
});
