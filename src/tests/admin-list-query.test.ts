import { describe, expect, it } from "vitest";
import {
  buildAdminListHref,
  buildSearchOrFilter,
  parseAdminListQuery,
  sanitizeAdminSearch,
} from "@/lib/admin/list-query";

describe("admin list query helpers", () => {
  it("clamps pages and computes an inclusive database range", () => {
    expect(parseAdminListQuery({ page: "3", q: "  Sara  " }, 20)).toEqual({
      page: 3,
      query: "Sara",
      from: 40,
      to: 59,
    });
    expect(parseAdminListQuery({ page: "-8" }).page).toBe(1);
    expect(parseAdminListQuery({ page: "not-a-number" }).page).toBe(1);
  });

  it("removes raw PostgREST control syntax from user input", () => {
    expect(sanitizeAdminSearch("x%),is_admin.eq.true")).toBe(
      "x is_admin.eq.true",
    );
    expect(sanitizeAdminSearch("سارة@example.com")).toBe("سارة@example.com");
  });

  it("builds filters only from trusted columns", () => {
    expect(buildSearchOrFilter(["email", "full_name"], "omar")).toBe(
      "email.ilike.%omar%,full_name.ilike.%omar%",
    );
    expect(buildSearchOrFilter(["email"], "")).toBe("");
  });

  it("preserves search while paging", () => {
    expect(buildAdminListHref("/app/admin/users", 2, "a@b.com")).toBe(
      "/app/admin/users?q=a%40b.com&page=2",
    );
    expect(buildAdminListHref("/app/admin/users", 1, "")).toBe(
      "/app/admin/users",
    );
  });
});
