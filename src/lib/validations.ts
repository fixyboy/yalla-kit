import { z } from "zod";

/** Shared input validation for API routes and forms. */

export const waitlistSchema = z.object({
  email: z.email(),
  name: z.string().trim().max(100).optional(),
  twitterAccount: z.string().trim().max(100).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  message: z.string().trim().min(10).max(5000),
});
