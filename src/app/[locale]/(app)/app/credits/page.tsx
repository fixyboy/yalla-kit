import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { appConfig } from "@/config/app.config";
import { creditTypes, type CreditType } from "@/config/credits.config";
import {
  computeBalancesByType,
  summarizeCreditMetadata,
  type CreditHistoryItem,
  type CreditTransactionType,
} from "@/lib/credits/ledger";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditsClient } from "./credits-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "credits" });
  return { title: t("title") };
}

/**
 * Credits: current balance and one-time credit pack purchases via
 * checkout. The client part reads ?status= search params, so it renders
 * inside Suspense (server shell pattern, mirrors the billing page).
 */
export default async function CreditsPage() {
  if (!appConfig.features.credits) notFound();

  const t = await getTranslations("credits");

  let balances = Object.fromEntries(
    creditTypes.map((creditType) => [creditType, 0]),
  ) as Record<CreditType, number>;
  let transactions: CreditHistoryItem[] = [];
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      // RLS: users only ever see their own rows. The full lightweight
      // ledger computes exact balances; only recent detail is serialized.
      const [ledgerResult, historyResult] = await Promise.all([
        supabase
          .from("credit_transactions")
          .select("type, credit_type, amount")
          .eq("user_id", user.id),
        supabase
          .from("credit_transactions")
          .select("id, type, credit_type, amount, metadata, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      if (ledgerResult.data) {
        balances = computeBalancesByType(
          ledgerResult.data.map((row) => ({
            type: row.type,
            creditType: row.credit_type,
            amount: row.amount,
          })),
        );
      }

      if (historyResult.data) {
        transactions = historyResult.data
          .filter((row) =>
            creditTypes.includes(row.credit_type as CreditType),
          )
          .map((row) => {
            const metadata = summarizeCreditMetadata(row.metadata);
            return {
              id: row.id,
              type: row.type as CreditTransactionType,
              creditType: row.credit_type as CreditType,
              amount: row.amount,
              reason: metadata.reason,
              packId: metadata.packId,
              createdAt: row.created_at,
            };
          });
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      <Suspense
        fallback={
          <div className="mt-8 flex flex-col gap-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        }
      >
        <CreditsClient balances={balances} transactions={transactions} />
      </Suspense>
    </div>
  );
}
