"use client";

import { Boxes, ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Menu, Package, ShoppingCart } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION, type Permission } from "@/constants/permissions";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { AdminThemePicker } from "./admin-theme-picker";
import { AdminLanguageSwitcher } from "./admin-language-switcher";

const NAV_ITEMS: Array<{
  href: string;
  labelKey: "dashboard" | "products" | "inventory" | "orders";
  icon: typeof LayoutDashboard;
  permission: Permission | null;
}> = [
  { href: "/admin/dashboard", labelKey: "dashboard", icon: LayoutDashboard, permission: null },
  { href: "/admin/products", labelKey: "products", icon: Package, permission: PERMISSION.PRODUCTS_VIEW },
  { href: "/admin/inventory", labelKey: "inventory", icon: Boxes, permission: PERMISSION.INVENTORY_VIEW },
  { href: "/admin/orders", labelKey: "orders", icon: ShoppingCart, permission: PERMISSION.ORDERS_VIEW },
];

function MobileSidebarOpener() {
  const { setOpenMobile } = useSidebar();
  const t = useTranslations("admin.nav");

  return (
    <button
      onClick={() => setOpenMobile(true)}
      aria-label={t("openMenu")}
      className="fixed top-4 left-4 z-40 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg md:hidden"
    >
      <Menu className="size-5" />
    </button>
  );
}

function DesktopCollapseToggle() {
  const { state, toggleSidebar } = useSidebar();

  return (
    <button
      onClick={toggleSidebar}
      aria-label={state === "collapsed" ? "Expand sidebar" : "Collapse sidebar"}
      className="absolute top-20 -right-3 z-20 hidden size-6 items-center justify-center rounded-full bg-background text-foreground shadow-md ring-1 ring-border transition-colors hover:bg-muted md:flex"
    >
      {state === "collapsed" ? <ChevronRight className="size-3.5" /> : <ChevronLeft className="size-3.5" />}
    </button>
  );
}

export function AdminSidebar() {
  const t = useTranslations("admin.nav");
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const navItems = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(session, item.permission),
  );

  async function handleLogout() {
    await signOut({ redirect: false });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      <MobileSidebarOpener />
      <Sidebar collapsible="icon">
        <DesktopCollapseToggle />
        <SidebarHeader>
          <div className="flex items-center gap-2 px-2 py-1.5">
            <span className="text-sm font-semibold group-data-[collapsible=icon]:hidden">
              {t("appName")}
            </span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={pathname === item.href}
                      tooltip={t(item.labelKey)}
                      render={<Link href={item.href} />}
                    >
                      <item.icon />
                      <span>{t(item.labelKey)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          {session?.user?.email && (
            <div className="truncate px-2 py-1 text-xs text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
              {session.user.email}
            </div>
          )}
          <SidebarMenu>
            <SidebarMenuItem>
              <AdminLanguageSwitcher />
            </SidebarMenuItem>
            <SidebarMenuItem>
              <AdminThemePicker />
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip={t("logout")} onClick={handleLogout}>
                <LogOut />
                <span>{t("logout")}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
    </>
  );
}
