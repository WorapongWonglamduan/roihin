"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { Checkbox } from "@/components/ui/checkbox";
import { productFields, productFieldsStockTracked, productSchema, productDefaultValues, type ProductFormValues } from "../form/config";

export interface ProductEditingItem {
  id: string;
  nameI18n: Record<string, string>;
  slug: string;
  descriptionI18n: Record<string, string>;
  basePrice: number;
  isActive: boolean;
  requiresModel: boolean;
  inventoryItem: { stock: number } | null;
}

export function ProductFormDialog({
  open,
  onOpenChange,
  editing,
  onCreated,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: ProductEditingItem | null;
  // Create only — navigates to the new product's manage page (media/options attach there).
  onCreated: (productId: string) => void;
  // Edit only — reloads whatever's showing the current basic-info summary.
  onSaved: () => void;
}) {
  const t = useTranslations("admin.products");
  const tCommon = useTranslations("common");
  // Purely a UI hint for the create dialog — not submitted anywhere. "Has options" is already
  // fully derivable from whether the product actually has OptionGroup rows once it exists; this
  // just sets the admin's expectation up front instead of them discovering it on the manage page.
  const [isCustomizable, setIsCustomizable] = useState(false);

  const tracksStockViaOptions = Boolean(editing && editing.inventoryItem == null);

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<ProductEditingItem, ProductFormValues>({
    open,
    editing,
    schema: productSchema,
    defaultValues: productDefaultValues,
    baseEndpoint: "/api/products",
    toFormValues: (item) => ({
      nameI18n: item.nameI18n,
      slug: item.slug,
      descriptionI18n: item.descriptionI18n,
      basePrice: item.basePrice,
      isActive: item.isActive,
      requiresModel: item.requiresModel,
      stockQuantity: item.inventoryItem?.stock ?? 0,
    }),
    onSuccess: (data) => {
      onOpenChange(false);
      toast.success(tCommon("toast.saved"));
      if (editing) {
        onSaved();
      } else {
        onCreated((data as { id: string }).id);
      }
    },
  });

  return (
    <EntityFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? t("editTitle") : t("addTitle")}
      fields={tracksStockViaOptions ? productFieldsStockTracked : productFields}
      control={control as never}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={submit}
      saveLabel={t("save")}
      savingLabel={t("saving")}
      cancelLabel={t("cancel")}
      contentClassName="sm:max-w-lg max-h-[85vh] overflow-y-auto"
    >
      {tracksStockViaOptions && <p className="text-sm text-muted-foreground">{t("stockTrackedViaOptionsNote")}</p>}
      {!editing && (
        <div className="flex flex-col gap-2 rounded-lg border p-3">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isCustomizable} onCheckedChange={(checked) => setIsCustomizable(Boolean(checked))} />
            {t("isCustomizableLabel")}
          </label>
          <p className="text-xs text-muted-foreground">
            {isCustomizable ? t("isCustomizableHintOn") : t("isCustomizableHintOff")}
          </p>
        </div>
      )}
    </EntityFormDialog>
  );
}
