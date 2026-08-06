"use client";

import { useTranslations } from "next-intl";
import { PackageOpen, Pencil, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShipmentFormDialog } from "../other/shipment-form-dialog";
import { useShipmentsListPage } from "./helper";

export function ShipmentsList() {
  const t = useTranslations("admin.shipments");
  const tOrders = useTranslations("admin.orders");
  const tCommon = useTranslations("common");
  const { table, pagination, actions, formDialog } = useShipmentsListPage();

  return (
    <div className="flex flex-col gap-4 p-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Truck className="size-4.5 text-primary" />
            </div>
            <div>
              <CardTitle>{t("title")}</CardTitle>
              <CardDescription>{t("itemCount", { count: pagination.total })}</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.order")}</TableHead>
                  <TableHead>{t("columns.customer")}</TableHead>
                  <TableHead>{t("columns.orderStatus")}</TableHead>
                  <TableHead>{t("columns.courier")}</TableHead>
                  <TableHead>{t("columns.trackingNumber")}</TableHead>
                  <TableHead>{t("columns.shipmentStatus")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.isLoading &&
                  Array.from({ length: 3 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 7 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full max-w-32" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!table.isLoading &&
                  table.items.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">#{order.id.slice(0, 10)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {order.customer.name ?? order.customer.email ?? "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{tOrders(`status.${order.status}`)}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{order.shipment?.courier ?? "-"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{order.shipment?.trackingNumber ?? "-"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {order.shipment ? t(`shipmentStatus.${order.shipment.status}`) : t("notSet")}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button variant="ghost" size="sm" onClick={() => actions.openEdit(order)}>
                            <Pencil />
                            {t("edit")}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {!table.isLoading && table.items.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <PackageOpen className="size-8 text-muted-foreground/50" />
                {t("empty")}
              </div>
            )}
          </div>

          {table.error && <p className="text-sm text-destructive">{table.error}</p>}

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t("itemCount", { count: pagination.total })}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => pagination.setPage(pagination.page - 1)}
              >
                {tCommon("pagination.previous")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page * pagination.limit >= pagination.total}
                onClick={() => pagination.setPage(pagination.page + 1)}
              >
                {tCommon("pagination.next")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <ShipmentFormDialog
        open={formDialog.open}
        onOpenChange={(open) => {
          if (!open) formDialog.onClose();
        }}
        item={formDialog.editing}
        onSaved={formDialog.onSaved}
      />
    </div>
  );
}
