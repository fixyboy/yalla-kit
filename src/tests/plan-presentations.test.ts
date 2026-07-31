import { describe, expect, it } from "vitest";
import { localizePlanPresentations } from "@/lib/plans/presentation";

const row = {
  plan_id: "pro",
  name_en: "Founder",
  name_ar: "المؤسس",
  description_en: "For founders",
  description_ar: "للمؤسسين",
  features_en: ["One", "", 12, "Two"],
  features_ar: ["واحد", "اثنان"],
  highlighted: false,
  hidden: true,
};

describe("plan presentations", () => {
  it("selects English fields and preserves visibility state", () => {
    expect(localizePlanPresentations([row], "en")).toEqual({
      pro: {
        planId: "pro",
        name: "Founder",
        description: "For founders",
        features: ["One", "Two"],
        highlighted: false,
        hidden: true,
      },
    });
  });

  it("selects Arabic fields and drops unknown plan ids", () => {
    expect(
      localizePlanPresentations(
        [row, { ...row, plan_id: "not-a-real-plan" }],
        "ar",
      ),
    ).toEqual({
      pro: {
        planId: "pro",
        name: "المؤسس",
        description: "للمؤسسين",
        features: ["واحد", "اثنان"],
        highlighted: false,
        hidden: true,
      },
    });
  });
});
