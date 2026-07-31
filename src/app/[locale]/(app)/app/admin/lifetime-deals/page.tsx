import { getLocale, getTranslations } from "next-intl/server";
import { plans } from "@/config/plans.config";
import { requireAdmin } from "@/lib/auth/require-admin";
import { hasServiceRoleEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerTimestamp } from "@/lib/server-time";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { expireLifetimeCode, generateLifetimeCodes } from "./actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("lifetimeTitle") };
}

export default async function AdminLifetimeDealsPage({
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
      <div className="mx-auto w-full max-w-6xl">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("lifetimeTitle")}
        </h1>
        <Card className="mt-8 border-amber-500/40 bg-amber-500/5">
          <CardContent className="pt-6 text-sm leading-relaxed">
            {t("notConfigured")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient();
  let codesQuery = admin.from("lifetime_codes").select(
    "id, code, plan_id, max_redemptions, redemption_count, expires_at, disabled_at, created_at",
    { count: "exact" },
  );
  if (listQuery.query) {
    codesQuery = codesQuery.or(
      buildSearchOrFilter(["code", "plan_id"], listQuery.query),
    );
  }
  const [{ data: codes, count }, now] = await Promise.all([
    codesQuery
      .order("created_at", { ascending: false })
      .range(listQuery.from, listQuery.to),
    getServerTimestamp(),
  ]);

  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("lifetimeTitle")}
        </h1>
        <p className="mt-2 text-muted-foreground">{t("lifetimeSubtitle")}</p>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>{t("generateCodes")}</CardTitle>
          <CardDescription>{t("generateCodesHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={generateLifetimeCodes} className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2">
              <Label htmlFor="prefix">{t("codePrefix")}</Label>
              <Input
                id="prefix"
                name="prefix"
                placeholder="YALLA"
                minLength={2}
                maxLength={12}
                pattern="[A-Za-z0-9]+"
                required
                dir="ltr"
                className="uppercase"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="codeCount">{t("codeCount")}</Label>
              <Input
                id="codeCount"
                name="count"
                type="number"
                defaultValue={1}
                min={1}
                max={100}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lifetimePlan">{t("colPlan")}</Label>
              <select
                id="lifetimePlan"
                name="planId"
                defaultValue="pro"
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
              >
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {tPricing(`plans.${plan.id}.name`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxRedemptions">
                {t("maxRedemptions")}
              </Label>
              <Input
                id="maxRedemptions"
                name="maxRedemptions"
                type="number"
                defaultValue={1}
                min={1}
                max={10000}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expiresAt">{t("expiresAt")}</Label>
              <Input id="expiresAt" name="expiresAt" type="datetime-local" />
            </div>
            <div className="md:col-span-2 lg:col-span-5">
              <Button type="submit">{t("generateCodesButton")}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <form className="mt-8 flex max-w-sm gap-2" action="">
        <Input
          type="search"
          name="q"
          defaultValue={listQuery.query}
          placeholder={t("codeSearchPlaceholder")}
          dir="ltr"
        />
        <Button type="submit" variant="outline">
          {t("search")}
        </Button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("code")}</TableHead>
              <TableHead>{t("colPlan")}</TableHead>
              <TableHead>{t("redemptions")}</TableHead>
              <TableHead>{t("expiresAt")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!codes || codes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  {t("noLifetimeCodes")}
                </TableCell>
              </TableRow>
            ) : (
              codes.map((code) => {
                const dateExpired =
                  code.expires_at && new Date(code.expires_at).getTime() <= now;
                const exhausted =
                  code.redemption_count >= code.max_redemptions;
                const isActive =
                  !code.disabled_at && !dateExpired && !exhausted;
                const status = code.disabled_at
                  ? "disabled"
                  : dateExpired
                    ? "expired"
                    : exhausted
                      ? "used"
                      : "active";

                return (
                  <TableRow key={code.id}>
                    <TableCell>
                      <code dir="ltr" className="rounded bg-muted px-2 py-1 text-xs font-semibold">
                        {code.code}
                      </code>
                    </TableCell>
                    <TableCell>
                      {tPricing(`plans.${code.plan_id as "free" | "pro" | "business"}.name`)}
                    </TableCell>
                    <TableCell dir="ltr">
                      {code.redemption_count} / {code.max_redemptions}
                    </TableCell>
                    <TableCell>
                      {code.expires_at
                        ? dateFormat.format(new Date(code.expires_at))
                        : t("never")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={isActive ? "default" : "secondary"}>
                        {t(`lifetimeStatus.${status}`)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {isActive ? (
                        <form action={expireLifetimeCode}>
                          <input type="hidden" name="codeId" value={code.id} />
                          <Button type="submit" size="sm" variant="outline">
                            {t("expireCode")}
                          </Button>
                        </form>
                      ) : (
                        <span className="text-muted-foreground">{t("notAvailable")}</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      <AdminPagination
        path="/app/admin/lifetime-deals"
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
