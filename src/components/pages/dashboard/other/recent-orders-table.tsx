import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/format-currency";
import type { DashboardStats } from "@/lib/dashboard/get-stats";

export async function RecentOrdersTable({ orders }: { orders: DashboardStats["recentOrders"] }) {
  const t = await getTranslations("admin.dashboard");
  const tOrders = await getTranslations("admin.orders");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("recentOrders.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("recentOrders.empty")}</p>
        ) : (
          <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tOrders("columns.id")}</TableHead>
                  <TableHead>{tOrders("columns.customer")}</TableHead>
                  <TableHead>{tOrders("columns.total")}</TableHead>
                  <TableHead>{tOrders("columns.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">
                      <Link href={`/admin/orders/${order.id}`} className="hover:underline">
                        #{order.id.slice(0, 10)}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {order.customer.name ?? order.customer.email ?? "-"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatCurrency(order.totalPrice)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{tOrders(`status.${order.status}`)}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
