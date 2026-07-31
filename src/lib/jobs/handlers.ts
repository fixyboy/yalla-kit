import "server-only";

import { z } from "zod";
import { sendMail } from "@/lib/email/send-mail";

type JobHandler = (payload: Record<string, unknown>) => Promise<void>;

const emailPayloadSchema = z.object({
  to: z.email(),
  subject: z.string().trim().min(1).max(200),
  html: z.string().min(1).max(200000),
  text: z.string().max(200000).optional(),
  replyTo: z.email().optional(),
});

const handlers: Record<string, JobHandler> = {
  async email(payload) {
    await sendMail(emailPayloadSchema.parse(payload));
  },
};

export async function dispatchBackgroundJob(
  jobType: string,
  payload: Record<string, unknown>,
) {
  const handler = handlers[jobType];
  if (!handler) throw new Error(`No background job handler for ${jobType}`);
  await handler(payload);
}
