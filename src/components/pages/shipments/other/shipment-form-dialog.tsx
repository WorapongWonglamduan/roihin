"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { useEntityForm } from "@/hooks/useEntityForm";
import { ShipmentStatus } from "@/generated/prisma/enums";
import { getShipmentFields, shipmentSchema, shipmentDefaultValues } from "../form/config";
import type { ShipmentListItem } from "../list/helper";

export function ShipmentFormDialog({
  open,
  onOpenChange,
  item,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ShipmentListItem | null;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.shipments");
  const tOrders = useTranslations("admin.orders");
  const tCommon = useTranslations("common");

  const statusOptions = Object.values(ShipmentStatus).map((value) => ({ value, label: t(`shipmentStatus.${value}`) }));

  // Always a PUT-upsert against the same order-scoped endpoint (a Shipment row may not exist
  // yet for this order) — doesn't fit useEntityFormDialog's POST-vs-PATCH-by-nullable-id shape
  // (there's no "create" mode here, only ever PUT), so this calls useEntityForm directly, same
  // as the page-based version this replaces. Also composes EntityDialog directly rather than
  // EntityFormDialog since the order-summary block needs to render above the fields, not below.
  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema: shipmentSchema,
    defaultValues: shipmentDefaultValues,
    endpoint: item ? `/api/shipments/${item.id}` : "",
    method: "PUT",
    onSuccess: () => {
      onOpenChange(false);
      onSaved();
      toast.success(tCommon("toast.saved"));
    },
  });

  useEffect(() => {
    if (!open || !item) return;
    form.reset(
      item.shipment
        ? { courier: item.shipment.courier ?? "", trackingNumber: item.shipment.trackingNumber ?? "", status: item.shipment.status }
        : shipmentDefaultValues,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item]);

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("editTitle", { order: item ? `#${item.id.slice(0, 10)}` : "" })}
      contentClassName="sm:max-w-lg"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button onClick={submit} disabled={isSubmitting}>
            {isSubmitting ? t("saving") : t("save")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {item && (
          <div className="flex flex-col gap-1 rounded-lg border bg-muted/30 p-3 text-sm">
            <span>{item.customer.name ?? item.customer.email ?? "-"}</span>
            <span className="text-muted-foreground">
              {t("orderStatusLabel")}: {tOrders(`status.${item.status}`)}
            </span>
          </div>
        )}
        <DynamicFormFields fields={getShipmentFields(statusOptions)} control={form.control as never} />
        {submitError && <p className="text-sm text-destructive">{submitError}</p>}
      </div>
    </EntityDialog>
  );
}
