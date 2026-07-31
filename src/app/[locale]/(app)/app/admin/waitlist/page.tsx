import { getLocale, getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createClient } from "@/lib/supabase/server";
import { hasServiceRoleEnv } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminDeleteButton } from "@/components/admin-delete-button";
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
import { deleteWaitlistEntry } from "./actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("waitlistTitle") };
}

/**
 * Waitlist entries. Reads under RLS: migration 0005 grants admins SELECT
 * on the waitlist, so the regular server client is enough here.
 */
export default async function AdminWaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdmin();
  const [t, locale, rawSearchParams] = await Promise.all([
    getTranslations("admin"),
    getLocale(),
    searchParams,
  ]);
  const listQuery = parseAdminListQuery(rawSearchParams);

  const supabase = await createClient();
  let entriesQuery = supabase
    .from("waitlist")
    .select("id, email, name, twitter_account, created_at", {
      count: "exact",
    });
  if (listQuery.query) {
    entriesQuery = entriesQuery.or(
      buildSearchOrFilter(
        ["email", "name", "twitter_account"],
        listQuery.query,
      ),
    );
  }
  const { data: entries, count } = await entriesQuery
    .order("created_at", { ascending: false })
    .range(listQuery.from, listQuery.to);

  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const canDelete = hasServiceRoleEnv();

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">
          {t("waitlistTitle")}
        </h1>
        <Button asChild variant="outline">
          {/* Plain <a>: a file download, not a client-side navigation. */}
          <a href="/api/app/admin/waitlist-export" download>
            {t("exportCsv")}
          </a>
        </Button>
      </div>

      <form className="mt-6 flex max-w-sm gap-2" action="">
        <Input
          type="search"
          name="q"
          defaultValue={listQuery.query}
          placeholder={t("waitlistSearchPlaceholder")}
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
              <TableHead>{t("colSocial")}</TableHead>
              <TableHead>{t("colCreated")}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {!entries || entries.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-8 text-center text-muted-foreground"
                >
                  {t("noWaitlist")}
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell dir="ltr" className="font-medium">
                    {entry.email}
                  </TableCell>
                  <TableCell>{entry.name || "-"}</TableCell>
                  <TableCell dir="ltr">
                    {entry.twitter_account || "-"}
                  </TableCell>
                  <TableCell>
                    {dateFormat.format(new Date(entry.created_at))}
                  </TableCell>
                  <TableCell className="text-end">
                    {canDelete && (
                      <AdminDeleteButton
                        action={deleteWaitlistEntry}
                        targetId={entry.id}
                        triggerLabel={t("delete")}
                        title={t("deleteWaitlistTitle")}
                        description={t("deleteWaitlistDescription", {
                          email: entry.email,
                        })}
                        cancelLabel={t("cancel")}
                        confirmLabel={t("deleteConfirm")}
                        pendingLabel={t("deleting")}
                        errorLabel={t("deleteError")}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <AdminPagination
        path="/app/admin/waitlist"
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
