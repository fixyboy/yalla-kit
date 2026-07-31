import "server-only";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const enqueueSchema = z.object({
  jobType: z.string().trim().regex(/^[a-z0-9_]{2,60}$/),
  payload: z.record(z.string(), z.unknown()).default({}),
  maxAttempts: z.number().int().min(1).max(10).default(3),
  runAfter: z.date().default(() => new Date()),
  dedupeKey: z.string().trim().min(1).max(200).optional(),
});

export type EnqueueBackgroundJobInput = z.input<typeof enqueueSchema>;

/** Server-only enqueue API. Dedupe conflicts are successful no-ops. */
export async function enqueueBackgroundJob(
  input: EnqueueBackgroundJobInput,
): Promise<{ id: string | null; duplicate: boolean }> {
  const parsed = enqueueSchema.parse(input);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("background_jobs")
    .insert({
      job_type: parsed.jobType,
      payload: parsed.payload,
      max_attempts: parsed.maxAttempts,
      run_after: parsed.runAfter.toISOString(),
      dedupe_key: parsed.dedupeKey ?? null,
    })
    .select("id")
    .single();

  if (error?.code === "23505" && parsed.dedupeKey) {
    return { id: null, duplicate: true };
  }
  if (error || !data) throw new Error("Failed to enqueue background job");
  return { id: data.id, duplicate: false };
}
