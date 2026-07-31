import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { isRtl } from "@/config/app.config";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  IMPERSONATION_COOKIE,
  parseImpersonationMarker,
} from "@/lib/auth/impersonation";
import { AppSidebar } from "@/components/app-sidebar";
import { AppBreadcrumbs } from "@/components/app-breadcrumbs";
import { ImpersonationBanner } from "@/components/impersonation-banner";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

/**
 * Shell for all protected /app pages: collapsible sidebar (mirrored under
 * RTL via the physical `side` prop), breadcrumb header, and the user menu.
 * The proxy already guards these routes; this layout only reads session
 * data for display.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  const cookieStore = await cookies();
  const impersonation = parseImpersonationMarker(
    cookieStore.get(IMPERSONATION_COOKIE)?.value,
  );

  let email: string | null = null;
  let avatarUrl: string | null = null;
  let isAdmin = false;
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    email = user?.email ?? null;
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_admin, avatar_url")
        .eq("user_id", user.id)
        .maybeSingle();
      isAdmin = profile?.is_admin === true;
      avatarUrl = profile?.avatar_url ?? null;
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar
        side={isRtl(locale) ? "right" : "left"}
        email={email}
        avatarUrl={avatarUrl}
        isAdmin={isAdmin}
      />
      <SidebarInset>
        {impersonation && (
          <ImpersonationBanner targetEmail={impersonation.targetEmail} />
        )}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ms-1" />
          <Separator orientation="vertical" className="me-2 h-4" />
          <AppBreadcrumbs />
        </header>
        <main className="flex-1 px-4 py-8 sm:px-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
