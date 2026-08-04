"use client";

import { useTranslations } from "next-intl";
import { Eye, PackageSearch, ShoppingCart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatCurrency } from "@/lib/format-currency";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useOrdersListPage } from "./helper";

const STATUS_BADGE_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending_payment: "outline",
  paid: "secondary",
  pending_review: "secondary",
  in_production: "secondary",
  shipped: "default",
  completed: "default",
  cancelled: "destructive",
};

function getInitials(value: string) {
  return value.slice(0, 2).toUpperCase();
}

export function OrdersList() {
  const t = useTranslations("admin.orders");
  const { table, filters, pagination } = useOrdersListPage();

  return (
    <div className="flex flex-col gap-4 p-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <ShoppingCart className="size-4.5 text-primary" />
            </div>
            <div>
              <CardTitle>{t("title")}</CardTitle>
              <CardDescription>{t("totalCount", { count: pagination.total })}</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <Input
            placeholder={t("searchPlaceholder")}
            value={filters.search}
            onChange={(e) => filters.setSearch(e.target.value)}
            className="max-w-xs"
          />

          <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.id")}</TableHead>
                  <TableHead>{t("columns.customer")}</TableHead>
                  <TableHead>{t("columns.items")}</TableHead>
                  <TableHead>{t("columns.total")}</TableHead>
                  <TableHead>{t("columns.status")}</TableHead>
                  <TableHead>{t("columns.createdAt")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.isLoading &&
                  Array.from({ length: 3 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 7 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full max-w-28" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!table.isLoading &&
                  table.items.map((order) => {
                    const customerLabel = order.customer.name ?? order.customer.email ?? "-";
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {order.id.slice(0, 10)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar size="sm">
                              <AvatarFallback>{getInitials(customerLabel)}</AvatarFallback>
                            </Avatar>
                            <span>{customerLabel}</span>
                          </div>
                        </TableCell>
                        <TableCell>{order.items.length}</TableCell>
                        <TableCell>{formatCurrency(order.totalPrice)}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_BADGE_VARIANT[order.status] ?? "secondary"}>
                            {t(`status.${order.status}`)}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              nativeButton={false}
                              render={<Link href={`/admin/orders/${order.id}`} />}
                            >
                              <Eye />
                              {t("view")}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>

            {!table.isLoading && table.items.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <PackageSearch className="size-8 text-muted-foreground/50" />
                {t("empty")}
              </div>
            )}
          </div>

          {table.error && <p className="text-sm text-destructive">{table.error}</p>}

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t("totalCount", { count: pagination.total })}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => pagination.setPage(pagination.page - 1)}
              >
                {t("previous")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page * pagination.limit >= pagination.total}
                onClick={() => pagination.setPage(pagination.page + 1)}
              >
                {t("next")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
