import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { hasServiceRoleEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlan, plans } from "@/config/plans.config";
import { creditTypes, type CreditType } from "@/config/credits.config";
import {
  computeBalancesByType,
  summarizeCreditMetadata,
} from "@/lib/credits/ledger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  adjustUserCredits,
  deleteUser,
  resetUserMfa,
  setUserAdmin,
  setUserPlan,
  startImpersonation,
} from "./actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("userTitle") };
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user: caller } = await requireAdmin();
  const [t, tPricing, tCredits, locale] = await Promise.all([
    getTranslations("admin"),
    getTranslations("pricing"),
    getTranslations("credits"),
    getLocale(),
  ]);
  const { id } = await params;

  if (!hasServiceRoleEnv()) notFound();

  const admin = createAdminClient();
  const [
    { data: authUser },
    { data: profile },
    { data: subscription },
    { data: mfa },
    { data: creditLedger },
    { data: creditHistory },
  ] = await Promise.all([
    admin.auth.admin.getUserById(id),
    admin.from("profiles").select("*").eq("user_id", id).maybeSingle(),
    admin
      .from("subscriptions")
      .select("provider, status, current_period_end")
      .eq("user_id", id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin.auth.admin.mfa.listFactors({ userId: id }),
    admin
      .from("credit_transactions")
      .select("type, credit_type, amount")
      .eq("user_id", id),
    admin
      .from("credit_transactions")
      .select("id, type, credit_type, amount, metadata, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (!authUser?.user) notFound();

  const planId = getPlan((profile?.plan_id as string) ?? "free").id;
  const isAdmin = profile?.is_admin === true;
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const creditBalances = computeBalancesByType(
    (creditLedger ?? []).map((row) => ({
      type: row.type,
      creditType: row.credit_type,
      amount: row.amount,
    })),
  );

  return (
    <div className="mx-auto w-full max-w-4xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("userTitle")}</h1>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle dir="ltr">{authUser.user.email}</CardTitle>
          <CardDescription>
            {t("joined", {
              date: dateFormat.format(new Date(authUser.user.created_at)),
            })}
            {profile?.full_name ? ` · ${profile.full_name}` : ""}
            {isAdmin && (
              <Badge variant="outline" className="ms-2">
                {t("adminBadge")}
              </Badge>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {subscription && (
            <>
              <div className="text-sm">
                <p className="font-medium">{t("subscriptionLabel")}</p>
                <p className="mt-1 text-muted-foreground">
                  {subscription.provider} · {subscription.status}
                  {subscription.current_period_end
                    ? ` · ${dateFormat.format(new Date(subscription.current_period_end))}`
                    : ""}
                </p>
              </div>
              <Separator />
            </>
          )}

          <form action={setUserPlan} className="flex items-end gap-2">
            <input type="hidden" name="userId" value={id} />
            <div className="flex flex-1 flex-col gap-2">
              <label htmlFor="planId" className="text-sm font-medium">
                {t("colPlan")}
              </label>
              <select
                id="planId"
                name="planId"
                defaultValue={planId}
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
              >
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {tPricing(`plans.${plan.id}.name`)}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" variant="outline">
              {t("savePlan")}
            </Button>
          </form>

          <Separator />

          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium">{t("creditsTitle")}</p>
              <p className="text-xs text-muted-foreground">
                {t("creditsAdminHint")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {creditTypes.map((creditType) => (
                <div key={creditType} className="rounded-lg border p-4">
                  <p className="text-xs text-muted-foreground">
                    {tCredits(`types.${creditType}`)}
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {new Intl.NumberFormat(locale).format(
                      creditBalances[creditType],
                    )}
                  </p>
                </div>
              ))}
            </div>

            <form
              action={adjustUserCredits}
              className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input type="hidden" name="userId" value={id} />
              <div className="space-y-2">
                <Label htmlFor="creditAction">{t("creditAction")}</Label>
                <select
                  id="creditAction"
                  name="action"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs"
                >
                  <option value="add">{t("creditAdd")}</option>
                  <option value="deduct">{t("creditDeduct")}</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="creditType">{t("creditType")}</Label>
                <select
                  id="creditType"
                  name="creditType"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs"
                >
                  {creditTypes.map((creditType) => (
                    <option key={creditType} value={creditType}>
                      {tCredits(`types.${creditType}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="creditAmount">{t("creditAmount")}</Label>
                <Input
                  id="creditAmount"
                  name="amount"
                  type="number"
                  min={1}
                  max={1000000}
                  required
                />
              </div>
              <div className="space-y-2 lg:col-span-2">
                <Label htmlFor="creditReason">{t("creditReason")}</Label>
                <div className="flex gap-2">
                  <Input
                    id="creditReason"
                    name="reason"
                    minLength={3}
                    maxLength={200}
                    placeholder={t("creditReasonPlaceholder")}
                    required
                  />
                  <Button type="submit">{t("creditApply")}</Button>
                </div>
              </div>
            </form>

            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{tCredits("history.type")}</TableHead>
                    <TableHead>{tCredits("history.creditType")}</TableHead>
                    <TableHead>{tCredits("history.amount")}</TableHead>
                    <TableHead>{tCredits("history.reason")}</TableHead>
                    <TableHead>{tCredits("history.date")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!creditHistory || creditHistory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        {tCredits("history.empty")}
                      </TableCell>
                    </TableRow>
                  ) : (
                    creditHistory.map((transaction) => {
                      const metadata = summarizeCreditMetadata(
                        transaction.metadata,
                      );
                      const type = transaction.type as
                        | "credit"
                        | "debit"
                        | "expired";
                      const creditType = transaction.credit_type as CreditType;
                      return (
                        <TableRow key={transaction.id}>
                          <TableCell>
                            {tCredits(`history.transactionTypes.${type}`)}
                          </TableCell>
                          <TableCell>
                            {creditTypes.includes(creditType)
                              ? tCredits(`types.${creditType}`)
                              : transaction.credit_type}
                          </TableCell>
                          <TableCell dir="ltr" className="font-medium">
                            {type === "credit" ? "+" : "-"}
                            {new Intl.NumberFormat(locale).format(
                              transaction.amount,
                            )}
                          </TableCell>
                          <TableCell>
                            {metadata.reason ??
                              tCredits(`history.defaultReasons.${type}`)}
                          </TableCell>
                          <TableCell>
                            {dateFormat.format(new Date(transaction.created_at))}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {id !== caller.id && (
            <>
              <Separator />
              <form
                action={startImpersonation}
                className="flex items-center justify-between gap-4"
              >
                <input type="hidden" name="userId" value={id} />
                <div>
                  <p className="text-sm font-medium">
                    {t("impersonateLabel")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("impersonateHint")}
                  </p>
                </div>
                <Button type="submit" variant="outline">
                  {t("impersonateButton")}
                </Button>
              </form>
            </>
          )}

          {(mfa?.factors?.length ?? 0) > 0 && (
            <>
              <Separator />
              <form
                action={resetUserMfa}
                className="flex items-center justify-between gap-4"
              >
                <input type="hidden" name="userId" value={id} />
                <div>
                  <p className="text-sm font-medium">{t("mfaResetLabel")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("mfaResetHint")}
                  </p>
                </div>
                <Button type="submit" variant="outline">
                  {t("mfaResetButton")}
                </Button>
              </form>
            </>
          )}

          <Separator />

          <form action={setUserAdmin} className="flex items-center justify-between gap-4">
            <input type="hidden" name="userId" value={id} />
            <input
              type="hidden"
              name="makeAdmin"
              value={isAdmin ? "false" : "true"}
            />
            <div>
              <p className="text-sm font-medium">{t("adminAccessLabel")}</p>
              <p className="text-xs text-muted-foreground">
                {id === caller.id
                  ? t("cannotDemoteSelf")
                  : isAdmin
                    ? t("adminAccessOn")
                    : t("adminAccessOff")}
              </p>
            </div>
            <Button
              type="submit"
              variant={isAdmin ? "destructive" : "outline"}
              disabled={id === caller.id && isAdmin}
            >
              {isAdmin ? t("removeAdmin") : t("makeAdmin")}
            </Button>
          </form>

          {id !== caller.id && (
            <>
              <Separator />
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
                <div>
                  <p className="text-sm font-medium text-destructive">
                    {t("deleteUserTitle")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("deleteUserHint")}
                  </p>
                </div>
                <AdminDeleteButton
                  action={deleteUser}
                  targetId={id}
                  triggerLabel={t("deleteUserButton")}
                  title={t("deleteUserConfirmTitle")}
                  description={t("deleteUserConfirmDescription", {
                    email: authUser.user.email ?? "",
                  })}
                  cancelLabel={t("cancel")}
                  confirmLabel={t("deleteConfirm")}
                  pendingLabel={t("deleting")}
                  errorLabel={t("deleteError")}
                  confirmationText={authUser.user.email ?? ""}
                  confirmationLabel={t("deleteUserConfirmationLabel", {
                    email: authUser.user.email ?? "",
                  })}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
