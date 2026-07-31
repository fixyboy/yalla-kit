"use client";

import { useTranslations } from "next-intl";
import {
  BarChart3,
  Coins,
  CreditCard,
  LayoutDashboard,
  ListChecks,
  Layers3,
  Mail,
  Settings,
  TicketCheck,
  TicketPercent,
  Users,
  type LucideIcon,
} from "lucide-react";
import { appConfig } from "@/config/app.config";
import { Link, usePathname } from "@/i18n/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { NavUser } from "@/components/nav-user";

/**
 * Single source of truth for app navigation. Later milestones (billing,
 * admin) append here; labels come from `app.nav.*` in messages.
 */
const NAV_ITEMS: { key: string; href: string; icon: LucideIcon }[] = [
  { key: "dashboard", href: "/app", icon: LayoutDashboard },
  { key: "billing", href: "/app/billing", icon: CreditCard },
  { key: "credits", href: "/app/credits", icon: Coins },
  { key: "lifetime", href: "/app/lifetime", icon: TicketCheck },
  { key: "settings", href: "/app/settings", icon: Settings },
];

/** Rendered only for profiles.is_admin users. */
const ADMIN_NAV_ITEMS: { key: string; href: string; icon: LucideIcon }[] = [
  { key: "admin", href: "/app/admin", icon: BarChart3 },
  { key: "adminUsers", href: "/app/admin/users", icon: Users },
  { key: "adminPlans", href: "/app/admin/plans", icon: Layers3 },
  {
    key: "adminLifetimeDeals",
    href: "/app/admin/lifetime-deals",
    icon: TicketPercent,
  },
  { key: "adminWaitlist", href: "/app/admin/waitlist", icon: ListChecks },
  { key: "adminMessages", href: "/app/admin/messages", icon: Mail },
];

export function AppSidebar({
  side,
  email,
  avatarUrl,
  isAdmin,
}: {
  side: "left" | "right";
  email: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
}) {
  const t = useTranslations("app.nav");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const navItems = NAV_ITEMS.filter(
    (item) => item.key !== "credits" || appConfig.features.credits,
  );

  return (
    <Sidebar side={side} collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg">
              <Link href="/app" className="font-bold tracking-tight">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground">
                  {tCommon("appName").charAt(0)}
                </span>
                <span className="truncate">{tCommon("appName")}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.key}>
                  <SidebarMenuButton
                    asChild
                    tooltip={t(item.key)}
                    isActive={
                      item.href === "/app"
                        ? pathname === "/app"
                        : pathname.startsWith(item.href)
                    }
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{t(item.key)}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("admin")}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {ADMIN_NAV_ITEMS.map((item) => (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      asChild
                      tooltip={t(item.key)}
                      isActive={
                        item.href === "/app/admin"
                          ? pathname === "/app/admin"
                          : pathname.startsWith(item.href)
                      }
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{t(item.key)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <NavUser email={email} avatarUrl={avatarUrl} />
      </SidebarFooter>
    </Sidebar>
  );
}
