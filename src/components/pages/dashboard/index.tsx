import type { Session } from "next-auth";
import { getTranslations } from "next-intl/server";
import { AlertTriangle, Clock4, Package, ShieldCheck, ShoppingCart, ShoppingBag, Wallet } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PERMISSION } from "@/constants/permissions";
import { formatCurrency } from "@/lib/format-currency";
import type { DashboardStats } from "@/lib/dashboard/get-stats";
import { StatCard } from "./other/stat-card";
import { RecentOrdersTable } from "./other/recent-orders-table";

export async function DashboardPage({ session, stats }: { session: Session | null; stats: DashboardStats }) {
  const t = await getTranslations("admin.dashboard");
  const tNav = await getTranslations("admin.nav");
  const permissions = session?.user?.permissions ?? [];

  const quickActions = [
    {
      href: "/admin/products",
      icon: Package,
      title: tNav("products"),
      description: t("quickActions.products"),
      permission: PERMISSION.PRODUCTS_VIEW,
    },
    {
      href: "/admin/orders",
      icon: ShoppingCart,
      title: tNav("orders"),
      description: t("quickActions.orders"),
      permission: PERMISSION.ORDERS_VIEW,
    },
  ].filter((action) => permissions.includes(action.permission));

  return (
    <div className="flex flex-1 flex-col gap-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("welcome", { name: session?.user?.name ?? session?.user?.email ?? "" })}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ShoppingBag} label={t("stats.todayOrders")} value={String(stats.todayOrderCount)} />
        <StatCard icon={Wallet} label={t("stats.todayRevenue")} value={formatCurrency(stats.todayRevenue)} />
        <StatCard icon={Clock4} label={t("stats.pendingOrders")} value={String(stats.pendingOrderCount)} />
        <StatCard
          icon={AlertTriangle}
          label={t("stats.lowStock")}
          value={String(stats.lowStockCount)}
          tone={stats.lowStockCount > 0 ? "warning" : "default"}
        />
      </div>

      <RecentOrdersTable orders={stats.recentOrders} />

      {quickActions.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action) => (
            <Link key={action.href} href={action.href}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <action.icon className="size-4.5 text-primary" />
                    </div>
                    <CardTitle>{action.title}</CardTitle>
                  </div>
                  <CardDescription>{action.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {permissions.length > 0 && (
        <Card size="sm" className="w-fit max-w-full">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-muted-foreground" />
              <CardTitle className="text-sm">{t("permissionsTitle")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((permission) => (
                <Badge key={permission} variant="outline">
                  {permission}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
