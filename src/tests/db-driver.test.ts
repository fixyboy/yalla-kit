import { describe, expect, it } from "vitest";
import { resolveDbDriver } from "@/db/driver";

describe("resolveDbDriver", () => {
  it("picks neon for a neon.tech url", () => {
    expect(
      resolveDbDriver("postgres://user:pass@ep-cool-name.us-east-2.aws.neon.tech/neondb"),
    ).toBe("neon");
  });

  it("picks postgres for a supabase pooler url", () => {
    expect(
      resolveDbDriver(
        "postgres://postgres.abcdefgh:pass@aws-0-eu-central-1.pooler.supabase.com:5432/postgres",
      ),
    ).toBe("postgres");
  });

  it("picks postgres for a generic postgres url", () => {
    expect(resolveDbDriver("postgres://user:pass@localhost:5432/mydb")).toBe(
      "postgres",
    );
  });

  it("lets the override force neon over a supabase url", () => {
    expect(
      resolveDbDriver(
        "postgres://postgres.abcdefgh:pass@aws-0-eu-central-1.pooler.supabase.com:5432/postgres",
        "neon",
      ),
    ).toBe("neon");
  });

  it("lets the override force postgres over a neon.tech url", () => {
    expect(
      resolveDbDriver(
        "postgres://user:pass@ep-cool-name.us-east-2.aws.neon.tech/neondb",
        "postgres",
      ),
    ).toBe("postgres");
  });
});
