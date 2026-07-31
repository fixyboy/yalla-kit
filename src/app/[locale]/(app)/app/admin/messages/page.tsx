import { getLocale, getTranslations } from "next-intl/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { hasServiceRoleEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { AdminPagination } from "@/components/admin-pagination";
import {
  ADMIN_PAGE_SIZE,
  buildSearchOrFilter,
  parseAdminListQuery,
} from "@/lib/admin/list-query";
import { deleteMessage, setMessageRead } from "./actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("messagesTitle") };
}

/** Contact messages inbox (admin RLS read; writes via server action). */
export default async function AdminMessagesPage({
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
  let messagesQuery = supabase
    .from("contacts")
    .select("id, name, email, company, message, created_at, read_at", {
      count: "exact",
    });
  if (listQuery.query) {
    messagesQuery = messagesQuery.or(
      buildSearchOrFilter(
        ["name", "email", "company", "message"],
        listQuery.query,
      ),
    );
  }
  const { data: messages, count } = await messagesQuery
    .order("created_at", { ascending: false })
    .range(listQuery.from, listQuery.to);

  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const canMutate = hasServiceRoleEnv();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">
        {t("messagesTitle")}
      </h1>

      <form className="mt-6 flex max-w-sm gap-2" action="">
        <Input
          type="search"
          name="q"
          defaultValue={listQuery.query}
          placeholder={t("messageSearchPlaceholder")}
        />
        <Button type="submit" variant="outline">
          {t("search")}
        </Button>
      </form>

      {!messages || messages.length === 0 ? (
        <p className="mt-8 text-muted-foreground">{t("noMessages")}</p>
      ) : (
        <Card className="mt-8">
          <CardContent>
            <ul className="flex flex-col">
              {messages.map((message, index) => (
                <li key={message.id}>
                  {index > 0 && <Separator className="my-4" />}
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {message.name}
                      {message.company ? ` · ${message.company}` : ""}
                      <span
                        dir="ltr"
                        className="ms-2 font-normal text-muted-foreground"
                      >
                        {message.email}
                      </span>
                      {!message.read_at && (
                        <Badge className="ms-2">{t("unread")}</Badge>
                      )}
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-muted-foreground">
                        {dateFormat.format(new Date(message.created_at))}
                      </p>
                      {canMutate && (
                        <form action={setMessageRead}>
                          <input type="hidden" name="id" value={message.id} />
                          <input
                            type="hidden"
                            name="read"
                            value={message.read_at ? "false" : "true"}
                          />
                          <Button type="submit" variant="ghost" size="sm">
                            {message.read_at ? t("markUnread") : t("markRead")}
                          </Button>
                        </form>
                      )}
                      {canMutate && (
                        <AdminDeleteButton
                          action={deleteMessage}
                          targetId={message.id}
                          triggerLabel={t("delete")}
                          title={t("deleteMessageTitle")}
                          description={t("deleteMessageDescription", {
                            email: message.email,
                          })}
                          cancelLabel={t("cancel")}
                          confirmLabel={t("deleteConfirm")}
                          pendingLabel={t("deleting")}
                          errorLabel={t("deleteError")}
                        />
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                    {message.message}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      <AdminPagination
        path="/app/admin/messages"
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
