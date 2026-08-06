"use client";

import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { toast } from "sonner";
import { Info } from "lucide-react";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { getLocalizedField } from "@/lib/i18n/content";
import { PRODUCT_TYPE, type ProductTypeValue } from "@/constants/product-types";
import { OptionGroupsManager } from "./option-groups-manager";
import { MediaManager } from "./media-manager";
import { useEntityMedia } from "./media-helper";
import { usePendingMedia } from "./pending-media-helper";
import { ProductTypeSelector } from "./product-type-selector";
import { productFields, productSchema, productDefaultValues, type ProductFormValues } from "../form/config";

export interface ProductEditingItem {
  id: string;
  nameI18n: Record<string, string>;
  slug: string;
  descriptionI18n: Record<string, string>;
  basePrice: number;
  isActive: boolean;
  requiresModel: boolean;
  type: ProductTypeValue;
  inventoryItem: { stock: number } | null;
}

// Renders once a productId exists (just-created or opened for edit) — a separate component so
// useEntityMedia is only ever called while actually mounted, never conditionally within
// ProductManageDialog itself (which would break the rules of hooks).
function ProductManageSections({ productId, productType }: { productId: string; productType: ProductTypeValue }) {
  const media = useEntityMedia(`/api/products/${productId}`);
  return (
    <>
      {productType !== PRODUCT_TYPE.SIMPLE && <OptionGroupsManager productId={productId} productType={productType} />}
      <MediaManager media={media} />
    </>
  );
}

export function ProductManageDialog({
  open,
  onOpenChange,
  editingId,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // null = create mode. A product id opens straight into the combined edit/manage view.
  editingId: string | null;
  // Called once the dialog is dismissed after any create/edit activity, so the list can reload.
  onDone: () => void;
}) {
  const t = useTranslations("admin.products");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  const [editingItem, setEditingItem] = useState<ProductEditingItem | null>(null);
  const [isLoadingExisting, setIsLoadingExisting] = useState(false);
  // Lets the media gallery (photos/models) be usable on the create form itself, before the
  // product exists — same MediaManager UI as Phase 2, just backed by local state until
  // the create submit links these into real ProductMedia rows (see transformCreateBody below).
  const pendingMedia = usePendingMedia();

  useEffect(() => {
    if (!open) return;
    if (!editingId) {
      setEditingItem(null);
      // Dialog reopening fresh for a new create — pendingMedia is a separate useState hook that
      // isn't reset by react-hook-form's own form.reset() (see useEntityFormDialog below), and
      // this component stays mounted across dialog open/close, so without this a previous
      // create session's uploaded photos would still show up here.
      pendingMedia.reset();
      return;
    }
    setIsLoadingExisting(true);
    fetch(`/api/products/${editingId}`)
      .then((res) => res.json())
      .then((data) =>
        setEditingItem({
          id: data.id,
          nameI18n: data.nameI18n,
          slug: data.slug,
          descriptionI18n: data.descriptionI18n,
          basePrice: Number(data.basePrice),
          isActive: data.isActive,
          requiresModel: data.requiresModel,
          type: data.type,
          inventoryItem: data.inventoryItem ? { stock: data.inventoryItem.stock } : null,
        }),
      )
      .finally(() => setIsLoadingExisting(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId]);

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<ProductEditingItem, ProductFormValues>({
    open,
    editing: editingItem,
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
      type: item.type,
    }),
    transformCreateBody: (values) => ({
      ...values,
      media: pendingMedia.pendingItems.map(({ kind, url, isPrimary, sortOrder }) => ({
        kind,
        url,
        isPrimary,
        sortOrder,
      })),
    }),
    onSuccess: (data) => {
      toast.success(tCommon("toast.saved"));
      if (!editingItem) {
        // First save while creating — the product now exists, so the dialog stays open and
        // expands in place to the options/media view instead of closing.
        const created = data as {
          id: string;
          nameI18n: Record<string, string>;
          slug: string;
          descriptionI18n: Record<string, string>;
          basePrice: string | number;
          isActive: boolean;
          requiresModel: boolean;
          type: ProductTypeValue;
        };
        setEditingItem({
          id: created.id,
          nameI18n: created.nameI18n,
          slug: created.slug,
          descriptionI18n: created.descriptionI18n,
          basePrice: Number(created.basePrice),
          isActive: created.isActive,
          requiresModel: created.requiresModel,
          type: created.type,
          inventoryItem: { stock: 0 },
        });
      }
    },
  });

  const tracksStockViaOptions = Boolean(editingItem && editingItem.inventoryItem == null);

  function handleFinish() {
    onOpenChange(false);
    onDone();
  }

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingItem ? getLocalizedField(editingItem.nameI18n, locale) : t("addTitle")}
      contentClassName="sm:max-w-2xl"
      footer={
        editingItem ? (
          <Button onClick={handleFinish}>{t("doneButton")}</Button>
        ) : (
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={submit} disabled={isSubmitting}>
              {isSubmitting ? t("saving") : t("save")}
            </Button>
          </>
        )
      }
    >
      {isLoadingExisting ? (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Info className="size-4.5 text-primary" />
                </div>
                <CardTitle>{t("basicInfoTitle")}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {!editingItem && <ProductTypeSelector control={control} />}

              <DynamicFormFields fields={productFields} control={control as never} />

              {editingItem && tracksStockViaOptions && (
                <p className="text-sm text-muted-foreground">{t("stockTrackedViaOptionsNote")}</p>
              )}

              {submitError && <p className="text-sm text-destructive">{submitError}</p>}

              {editingItem && (
                <Button className="w-fit" onClick={submit} disabled={isSubmitting}>
                  {isSubmitting ? t("saving") : t("save")}
                </Button>
              )}
            </CardContent>
          </Card>

          {!editingItem && <MediaManager media={pendingMedia} />}

          {editingItem && <ProductManageSections productId={editingItem.id} productType={editingItem.type} />}
        </div>
      )}
    </EntityDialog>
  );
}
