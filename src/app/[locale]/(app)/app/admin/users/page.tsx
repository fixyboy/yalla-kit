import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { hasServiceRoleEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlan } from "@/config/plans.config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AdminPagination } from "@/components/admin-pagination";
import {
  ADMIN_PAGE_SIZE,
  buildSearchOrFilter,
  parseAdminListQuery,
} from "@/lib/admin/list-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("usersTitle") };
}

/**
 * Database-backed user management. Profile emails are synchronized from
 * Supabase Auth by migration 0014, enabling real search and pagination.
 */
export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdmin();
  const [t, tPricing, locale, rawSearchParams] = await Promise.all([
    getTranslations("admin"),
    getTranslations("pricing"),
    getLocale(),
    searchParams,
  ]);
  const listQuery = parseAdminListQuery(rawSearchParams);

  if (!hasServiceRoleEnv()) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="text-3xl font-bold tracking-tight">{t("usersTitle")}</h1>
        <Card className="mt-8 border-amber-500/40 bg-amber-500/5">
          <CardContent className="text-sm leading-relaxed">
            {t("notConfigured")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient();
  let profilesQuery = admin
    .from("profiles")
    .select("user_id, email, full_name, plan_id, is_admin, created_at", {
      count: "exact",
    });
  if (listQuery.query) {
    profilesQuery = profilesQuery.or(
      buildSearchOrFilter(["email", "full_name"], listQuery.query),
    );
  }
  const { data: profileRows, count } = await profilesQuery
    .order("created_at", { ascending: false })
    .range(listQuery.from, listQuery.to);

  const users = (profileRows ?? []).map((profile) => ({
    id: profile.user_id,
    email: profile.email ?? "",
    createdAt: profile.created_at,
    fullName: profile.full_name ?? "",
    // getPlan keeps message lookups safe if an old custom id remains.
    planId: getPlan(profile.plan_id ?? "free").id,
    isAdmin: profile.is_admin === true,
  }));

  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <div className="mx-auto w-full max-w-5xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("usersTitle")}</h1>

      <form className="mt-6 flex max-w-sm gap-2" action="">
        <Input
          type="search"
          name="q"
          defaultValue={listQuery.query}
          placeholder={t("searchPlaceholder")}
        />
        <Button type="submit" variant="outline">
          {t("search")}
        </Button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("colEmail")}</TableHead>
              <TableHead>{t("colName")}</TableHead>
              <TableHead>{t("colPlan")}</TableHead>
              <TableHead>{t("colCreated")}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-8 text-center text-muted-foreground"
                >
                  {t("noUsers")}
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell dir="ltr" className="font-medium">
                    {user.email}
                    {user.isAdmin && (
                      <Badge variant="outline" className="ms-2">
                        {t("adminBadge")}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{user.fullName || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {tPricing(`plans.${user.planId}.name`)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {dateFormat.format(new Date(user.createdAt))}
                  </TableCell>
                  <TableCell className="text-end">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/app/admin/users/${user.id}`}>
                        {t("view")}
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <AdminPagination
        path="/app/admin/users"
        page={listQuery.page}
        pageSize={ADMIN_PAGE_SIZE}
        total={count ?? 0}
        query={listQuery.query}
        previousLabel={t("previousPage")}
        nextLabel={t("nextPage")}
        summary={t("paginationSummary", {
          page: listQuery.page,
          pages: Math.max(1, Math.ceil((count ?? 0) / ADMIN_PAGE_SIZE)),
          total: count ?? 0,
        })}
      />
    </div>
  );
}
