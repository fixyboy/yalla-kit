import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Locale-aware drop-in replacements for Next.js navigation APIs.
 * Always import Link/redirect/usePathname/useRouter from here, never
 * from next/link or next/navigation, or locale prefixes get lost.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
