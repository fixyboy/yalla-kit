"use client";

import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** Maps a path segment under /app to its `app.nav.*` message key. */
const SEGMENT_KEYS: Record<string, string> = {
  settings: "settings",
  billing: "billing",
  credits: "credits",
  lifetime: "lifetime",
  admin: "admin",
  users: "adminUsers",
  plans: "adminPlans",
  "lifetime-deals": "adminLifetimeDeals",
  waitlist: "adminWaitlist",
  messages: "adminMessages",
};

/**
 * Breadcrumb trail for the app shell header, derived from the pathname
 * (which next-intl already returns without the locale prefix).
 */
export function AppBreadcrumbs() {
  const t = useTranslations("app.nav");
  const pathname = usePathname();

  const segments = pathname
    .replace(/^\/app\/?/, "")
    .split("/")
    .filter(Boolean);

  const crumbs = [
    { href: "/app", label: t("dashboard") },
    ...segments.map((segment, index) => ({
      href: `/app/${segments.slice(0, index + 1).join("/")}`,
      label: SEGMENT_KEYS[segment]
        ? t(SEGMENT_KEYS[segment])
        : decodeURIComponent(segment),
    })),
  ];

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.href}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={crumb.href}>{crumb.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
