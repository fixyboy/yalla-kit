import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CRLF is normalized away so the multi-line assertions below hold on a
// Windows checkout or an extracted release archive, not just on LF.
function source(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8")
    .replace(/\r\n/g, "\n")
    .toLowerCase();
}

describe("parity security boundaries", () => {
  it("keeps lifetime redemption atomic and authenticated", () => {
    const sql = source("supabase/migrations/0012_parity_foundation.sql");
    expect(sql).toContain("for update");
    expect(sql).toContain("security definer");
    expect(sql).toContain("grant execute on function public.redeem_lifetime_code(text) to authenticated");
    expect(sql).toContain("revoke all on function public.redeem_lifetime_code(text) from public");
  });

  it("claims jobs concurrently only through the service role", () => {
    const claim = source("supabase/migrations/0015_background_job_claims.sql");
    const recovery = source("supabase/migrations/0016_background_job_stale_leases.sql");
    expect(claim).toContain("for update skip locked");
    expect(claim).toContain("to service_role");
    expect(recovery).toContain("worker lease expired after final attempt");
  });

  it("keeps uploads private and scoped to the authenticated user folder", () => {
    const sql = source("supabase/migrations/0012_parity_foundation.sql");
    expect(sql).toContain("'uploads',\n  'uploads',\n  false");
    expect(sql).toContain("(storage.foldername(name))[1] = auth.uid()::text");
  });

  it("runs the production image as a non-root user without copying env files", () => {
    const dockerfile = source("dockerfile");
    const ignore = source(".dockerignore");
    expect(dockerfile).toContain("user nextjs");
    expect(dockerfile).toContain(".next/standalone");
    expect(ignore).toContain(".env*");
  });
});
