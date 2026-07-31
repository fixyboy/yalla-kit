import "server-only";

import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { dispatchBackgroundJob } from "@/lib/jobs/handlers";
import { retryDelaySeconds, truncateJobError } from "@/lib/jobs/retry";

interface ClaimedJob {
  id: string;
  job_type: string;
  payload: Record<string, unknown> | null;
  attempts: number;
  max_attempts: number;
}

async function runClaimedJob(job: ClaimedJob, workerId: string) {
  const admin = createAdminClient();
  try {
    await dispatchBackgroundJob(job.job_type, job.payload ?? {});
    const completedAt = new Date().toISOString();
    const { error } = await admin
      .from("background_jobs")
      .update({
        status: "completed",
        completed_at: completedAt,
        updated_at: completedAt,
        locked_at: null,
        locked_by: null,
        last_error: null,
      })
      .eq("id", job.id)
      .eq("locked_by", workerId);
    if (error) throw error;
    return "completed" as const;
  } catch (error) {
    const terminal = job.attempts >= job.max_attempts;
    const now = Date.now();
    const { error: updateError } = await admin
      .from("background_jobs")
      .update({
        status: terminal ? "failed" : "queued",
        run_after: terminal
          ? new Date(now).toISOString()
          : new Date(
              now + retryDelaySeconds(job.attempts) * 1000,
            ).toISOString(),
        updated_at: new Date(now).toISOString(),
        locked_at: null,
        locked_by: null,
        last_error: truncateJobError(error),
      })
      .eq("id", job.id)
      .eq("locked_by", workerId);
    if (updateError) throw updateError;
    return terminal ? ("failed" as const) : ("retried" as const);
  }
}

export async function processBackgroundJobs(limit = 5) {
  const admin = createAdminClient();
  const workerId = `cron-${randomUUID()}`;
  const { data, error } = await admin.rpc("claim_background_jobs", {
    p_worker_id: workerId,
    p_limit: Math.min(Math.max(limit, 1), 25),
  });
  if (error) throw new Error("Failed to claim background jobs");

  const jobs = (data ?? []) as ClaimedJob[];
  const results = await Promise.all(
    jobs.map((job) => runClaimedJob(job, workerId)),
  );

  return {
    claimed: jobs.length,
    completed: results.filter((result) => result === "completed").length,
    retried: results.filter((result) => result === "retried").length,
    failed: results.filter((result) => result === "failed").length,
  };
}
