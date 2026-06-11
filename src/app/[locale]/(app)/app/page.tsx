import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/plans/get-user-plan";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type RecentMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
};

/**
 * In-app dashboard. For the site owner (profiles.is_admin, see migration
 * 0005) it doubles as the founder dashboard: waitlist and message counts
 * plus the latest messages, read straight from Supabase under RLS. No
 * separate admin panel needed at this stage; the founder IS the admin.
 */
export default async function DashboardPage() {
  const t = await getTranslations("app");
  const tPricing = await getTranslations("pricing");
  const locale = await getLocale();

  const configured = hasSupabaseEnv();
  let email: string | null = null;
  let isAdmin = false;
  let waitlistCount = 0;
  let messagesCount = 0;
  let recentMessages: RecentMessage[] = [];

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    email = user?.email ?? null;

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("user_id", user.id)
        .maybeSingle();
      isAdmin = profile?.is_admin === true;
    }

    if (isAdmin) {
      const [waitlist, contacts, recent] = await Promise.all([
        supabase.from("waitlist").select("id", { count: "exact", head: true }),
        supabase.from("contacts").select("id", { count: "exact", head: true }),
        supabase
          .from("contacts")
          .select("id, name, email, message, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);
      waitlistCount = waitlist.count ?? 0;
      messagesCount = contacts.count ?? 0;
      recentMessages = (recent.data as RecentMessage[]) ?? [];
    }
  }

  const plan = await getUserPlan();
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          {configured && (
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/app/settings">{t("settingsLink")}</Link>
              </Button>
              <SignOutButton />
            </div>
          )}
        </div>

        {!configured ? (
          <Card className="mt-8 border-amber-500/40 bg-amber-500/5">
            <CardContent className="text-sm leading-relaxed">
              {t("setupNotice")}
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="mt-8">
              <CardHeader>
                <CardTitle>{t("welcome")} 👋</CardTitle>
                {email && (
                  <CardDescription>{t("signedInAs", { email })}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="flex items-center gap-3 text-sm">
                <span className="text-muted-foreground">{t("planLabel")}:</span>
                <Badge variant="secondary">
                  {tPricing(`plans.${plan.id}.name`)}
                </Badge>
              </CardContent>
            </Card>

            {isAdmin && (
              <section className="mt-10">
                <h2 className="text-xl font-semibold tracking-tight">
                  {t("founderTitle")}
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardDescription>{t("waitlistCount")}</CardDescription>
                      <CardTitle className="text-4xl">{waitlistCount}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardDescription>{t("messagesCount")}</CardDescription>
                      <CardTitle className="text-4xl">{messagesCount}</CardTitle>
                    </CardHeader>
                  </Card>
                </div>

                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle className="text-base">
                      {t("recentMessages")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {recentMessages.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        {t("noMessages")}
                      </p>
                    ) : (
                      <ul className="flex flex-col">
                        {recentMessages.map((message, index) => (
                          <li key={message.id}>
                            {index > 0 && <Separator className="my-4" />}
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="text-sm font-semibold">
                                {message.name}
                                <span
                                  dir="ltr"
                                  className="ms-2 font-normal text-muted-foreground"
                                >
                                  {message.email}
                                </span>
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {dateFormat.format(new Date(message.created_at))}
                              </p>
                            </div>
                            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-foreground/80">
                              {message.message}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
