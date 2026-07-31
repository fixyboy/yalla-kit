"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { trackEvent } from "@/lib/analytics";
import {
  creditPacks,
  creditTypes,
  type CreditPackId,
  type CreditType,
} from "@/config/credits.config";
import type { CreditHistoryItem } from "@/lib/credits/ledger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function CreditsClient({
  balances,
  transactions,
}: {
  balances: Record<CreditType, number>;
  transactions: CreditHistoryItem[];
}) {
  const t = useTranslations("credits");
  const locale = useLocale();
  const searchParams = useSearchParams();

  const status = searchParams.get("status");
  const [busy, setBusy] = useState<CreditPackId | null>(null);
  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  function getReason(transaction: CreditHistoryItem) {
    if (transaction.reason) return transaction.reason;
    const pack = creditPacks.find((item) => item.id === transaction.packId);
    if (pack) {
      return t("history.purchasedPack", {
        pack: t(`packs.${pack.id}.name`),
      });
    }
    return t(`history.defaultReasons.${transaction.type}`);
  }

  async function startCheckout(packId: CreditPackId) {
    setBusy(packId);
    // Conversion signal: which credit pack a signed-in user tried to buy.
    trackEvent("credits_checkout_started", { pack: packId });
    try {
      const res = await fetch("/api/billing/credits-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId, locale }),
      });
      if (res.status === 503) {
        toast.error(t("notConfigured"));
        return;
      }
      if (!res.ok) {
        toast.error(t("error"));
        return;
      }
      const { url } = await res.json();
      window.location.href = url;
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-8 flex flex-col gap-6">
      {status === "success" && (
        <Alert>
          <AlertTitle>{t("successTitle")}</AlertTitle>
          <AlertDescription>{t("successBody")}</AlertDescription>
        </Alert>
      )}
      {status === "canceled" && (
        <Alert>
          <AlertTitle>{t("canceledTitle")}</AlertTitle>
          <AlertDescription>{t("canceledBody")}</AlertDescription>
        </Alert>
      )}

      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          {t("balanceTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("balanceSubtitle")}
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creditTypes.map((creditType) => (
            <Card key={creditType}>
              <CardHeader>
                <CardDescription>{t(`types.${creditType}`)}</CardDescription>
                <CardTitle className="text-4xl">
                  {new Intl.NumberFormat(locale).format(balances[creditType])}
                </CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          {t("buyCredits")}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {creditPacks.map((pack) => (
            <Card key={pack.id}>
              <CardHeader>
                <CardTitle>{t(`packs.${pack.id}.name`)}</CardTitle>
                <CardDescription>
                  {t(`packs.${pack.id}.description`)}
                </CardDescription>
                <p className="pt-2 text-3xl font-bold">
                  ${pack.price}
                  <span className="text-sm font-normal text-muted-foreground">
                    {t("creditsCount", { count: pack.credits })}
                  </span>
                </p>
              </CardHeader>
              <CardContent>
                <Button
                  className="w-full"
                  disabled={busy !== null}
                  onClick={() => startCheckout(pack.id)}
                >
                  {busy === pack.id ? t("redirecting") : t("buyPack")}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("history.title")}</CardTitle>
          <CardDescription>{t("history.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {t("history.empty")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("history.type")}</TableHead>
                    <TableHead>{t("history.creditType")}</TableHead>
                    <TableHead>{t("history.amount")}</TableHead>
                    <TableHead>{t("history.reason")}</TableHead>
                    <TableHead>{t("history.date")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        <Badge
                          variant={
                            transaction.type === "credit"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {t(`history.transactionTypes.${transaction.type}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>{t(`types.${transaction.creditType}`)}</TableCell>
                      <TableCell
                        dir="ltr"
                        className={
                          transaction.type === "credit"
                            ? "font-semibold text-emerald-600 dark:text-emerald-400"
                            : "font-semibold text-destructive"
                        }
                      >
                        {transaction.type === "credit" ? "+" : "-"}
                        {new Intl.NumberFormat(locale).format(transaction.amount)}
                      </TableCell>
                      <TableCell className="max-w-64 whitespace-normal">
                        {getReason(transaction)}
                      </TableCell>
                      <TableCell>
                        {dateFormat.format(new Date(transaction.createdAt))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
