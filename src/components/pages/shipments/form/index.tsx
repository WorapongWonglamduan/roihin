"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { ShipmentStatus } from "@/generated/prisma/enums";
import { getShipmentFields } from "./config";
import { useShipmentFormPage } from "./helper";

export function ShipmentForm({ orderId }: { orderId: string }) {
  const t = useTranslations("admin.shipments");
  const tOrders = useTranslations("admin.orders");
  const { order, form } = useShipmentFormPage(orderId);

  const statusOptions = Object.values(ShipmentStatus).map((value) => ({
    value,
    label: t(`shipmentStatus.${value}`),
  }));

  if (form.isLoadingInitial) {
    return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  }

  return (
    <div className="flex max-w-xl flex-col gap-6 p-8">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" nativeButton={false} render={<Link href="/admin/shipments" />}>
        <ArrowLeft />
        {t("backToList")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{t("editTitle", { order: `#${orderId.slice(0, 10)}` })}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {order && (
            <div className="flex flex-col gap-1 rounded-lg border bg-muted/30 p-3 text-sm">
              <span>{order.customer.name ?? order.customer.email ?? "-"}</span>
              <span className="text-muted-foreground">
                {t("orderStatusLabel")}: {tOrders(`status.${order.status}`)}
              </span>
            </div>
          )}

          <form onSubmit={form.submit} className="flex flex-col gap-6">
            <DynamicFormFields fields={getShipmentFields(statusOptions)} control={form.control} />
            {form.submitError && <p className="text-sm text-destructive">{form.submitError}</p>}
            <Button type="submit" disabled={form.isSubmitting} className="w-fit">
              {form.isSubmitting ? t("saving") : t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
