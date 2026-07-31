import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { hasServiceRoleEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerTimestamp } from "@/lib/server-time";
import { plans } from "@/config/plans.config";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("title") };
}

/** Admin overview: the four numbers a founder checks daily. */
export default async function AdminOverviewPage() {
  await requireAdmin();
  const [t, tPricing, now] = await Promise.all([
    getTranslations("admin"),
    getTranslations("pricing"),
    getServerTimestamp(),
  ]);

  if (!hasServiceRoleEnv()) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <Card className="mt-8 border-amber-500/40 bg-amber-500/5">
          <CardContent className="text-sm leading-relaxed">
            {t("notConfigured")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient();
  const since30Days = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();
  const [
    users,
    waitlist,
    unread,
    activeSubs,
    newUsers,
    newWaitlist,
    ...planCounts
  ] = await Promise.all([
    admin.from("profiles").select("user_id", { count: "exact", head: true }),
    admin.from("waitlist").select("id", { count: "exact", head: true }),
    admin
      .from("contacts")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
    admin
      .from("subscriptions")
      .select("id", { count: "exact", head: true })
      .in("status", ["active", "trialing"]),
    admin
      .from("profiles")
      .select("user_id", { count: "exact", head: true })
      .gte("created_at", since30Days),
    admin
      .from("waitlist")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since30Days),
    ...plans.map((plan) =>
      admin
        .from("profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("plan_id", plan.id),
    ),
  ]);

  const stats = [
    { key: "statUsers", value: users.count ?? 0, href: "/app/admin/users" },
    {
      key: "statWaitlist",
      value: waitlist.count ?? 0,
      href: "/app/admin/waitlist",
    },
    {
      key: "statUnread",
      value: unread.count ?? 0,
      href: "/app/admin/messages",
    },
    { key: "statActiveSubs", value: activeSubs.count ?? 0, href: null },
  ] as const;
  const totalUsers = users.count ?? 0;
  const activeRate = totalUsers
    ? Math.round(((activeSubs.count ?? 0) / totalUsers) * 100)
    : 0;
  const growthStats = [
    { key: "statNewUsers30", value: newUsers.count ?? 0 },
    { key: "statNewWaitlist30", value: newWaitlist.count ?? 0 },
    { key: "statActiveRate", value: `${activeRate}%` },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const card = (
            <Card key={stat.key} className="h-full transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardDescription>{t(stat.key)}</CardDescription>
                <CardTitle className="text-4xl">{stat.value}</CardTitle>
              </CardHeader>
            </Card>
          );
          return stat.href ? (
            <Link key={stat.key} href={stat.href}>
              {card}
            </Link>
          ) : (
            card
          );
        })}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("growthTitle")}</CardTitle>
            <CardDescription>{t("last30Days")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            {growthStats.map((stat) => (
              <div key={stat.key} className="rounded-lg border bg-muted/20 p-4">
                <p className="text-xs text-muted-foreground">{t(stat.key)}</p>
                <p className="mt-2 text-2xl font-bold">{stat.value}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("planBreakdownTitle")}</CardTitle>
            <CardDescription>{t("planBreakdownSubtitle")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {plans.map((plan, index) => {
              const count = planCounts[index]?.count ?? 0;
              const percentage = totalUsers
                ? Math.round((count / totalUsers) * 100)
                : 0;
              return (
                <div key={plan.id}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">
                      {tPricing(`plans.${plan.id}.name`)}
                    </span>
                    <span className="text-muted-foreground">
                      {t("planCount", { count, percentage })}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
