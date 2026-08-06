"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { OptionGroupKind } from "@/generated/prisma/enums";
import { PRODUCT_TYPE, type ProductTypeValue } from "@/constants/product-types";
import {
  optionGroupFields,
  optionGroupSchema,
  optionGroupDefaultValues,
  getOptionGroupCreateFields,
  optionGroupCreateSchema,
  optionGroupCreateDefaultValues,
  type OptionGroupFormValues,
  type OptionGroupCreateFormValues,
} from "./config";
import type { OptionGroupItem } from "./helper";

interface OptionGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  productType: ProductTypeValue;
  group: OptionGroupItem | null;
  onSaved: () => void;
}

export function OptionGroupDialog({ open, onOpenChange, productId, productType, group, onSaved }: OptionGroupDialogProps) {
  const t = useTranslations("admin.products.optionGroups");
  const tCommon = useTranslations("common");
  const isCreate = !group;
  // VARIANT products only ever need a single-choice-for-the-whole-piece group (size/color/etc.)
  // — "เลือกแยกต่อตำแหน่ง" (BEAD_CATALOG) and "กำหนดจำนวนเม็ด" (SIZE) are bead-arrangement
  // concepts that only make sense for a CONFIGURATOR product's 3D bead-by-bead customization, so
  // there's no real choice to offer here — skip the kind selector and lock new groups to
  // WHOLE_PIECE instead of asking the admin to pick from options that don't apply.
  const lockKindToWholePiece = isCreate && productType === PRODUCT_TYPE.VARIANT;

  const fields = useMemo(
    () =>
      isCreate && !lockKindToWholePiece
        ? getOptionGroupCreateFields(Object.values(OptionGroupKind).map((value) => ({ value, label: t(`kind.${value}`) })))
        : optionGroupFields,
    [isCreate, lockKindToWholePiece, t],
  );

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<
    OptionGroupItem,
    OptionGroupFormValues | OptionGroupCreateFormValues
  >({
    open,
    editing: group,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    schema: (isCreate && !lockKindToWholePiece ? optionGroupCreateSchema : optionGroupSchema) as any,
    defaultValues: isCreate && !lockKindToWholePiece ? optionGroupCreateDefaultValues : optionGroupDefaultValues,
    baseEndpoint: "/api/option-groups",
    toFormValues: (item) => ({ nameI18n: item.nameI18n, sortOrder: item.sortOrder }),
    transformCreateBody: (values) => ({
      ...values,
      productId,
      ...(lockKindToWholePiece ? { kind: OptionGroupKind.WHOLE_PIECE } : {}),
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
      title={group ? t("editTitle") : t("addTitle")}
      fields={fields}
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
