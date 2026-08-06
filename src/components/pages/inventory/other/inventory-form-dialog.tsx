"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { inventoryFields, inventorySchema, inventoryDefaultValues, type InventoryFormValues } from "../form/config";
import type { InventoryListItem } from "../list/helper";

export function InventoryFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: InventoryListItem | null;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.inventory");
  const tCommon = useTranslations("common");

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<InventoryListItem, InventoryFormValues>({
    open,
    editing,
    schema: inventorySchema,
    defaultValues: inventoryDefaultValues,
    baseEndpoint: "/api/inventory",
    toFormValues: (item) => ({
      nameI18n: item.nameI18n,
      stock: item.stock,
      lowStockThreshold: item.lowStockThreshold ?? undefined,
    }),
    onSuccess: () => {
      onOpenChange(false);
      onSaved();
      toast.success(tCommon("toast.saved"));
    },
  });

  return (
    <EntityFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? t("editTitle") : t("addTitle")}
      fields={inventoryFields}
      control={control}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={submit}
      saveLabel={t("save")}
      savingLabel={t("saving")}
      cancelLabel={t("cancel")}
    />
  );
}
