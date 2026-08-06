"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { OptionGroupKind } from "@/generated/prisma/enums";
import {
  optionFields,
  optionSchema,
  optionDefaultValues,
  sizeOptionFields,
  sizeOptionSchema,
  sizeOptionDefaultValues,
  type OptionFormValues,
  type SizeOptionFormValues,
} from "./config";
import type { OptionItem } from "./helper";

interface OptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  groupKind: OptionGroupKind;
  option: OptionItem | null;
  onSaved: () => void;
}

export function OptionDialog({ open, onOpenChange, groupId, groupKind, option, onSaved }: OptionDialogProps) {
  const t = useTranslations("admin.products.options");
  const tCommon = useTranslations("common");
  const isSize = groupKind === OptionGroupKind.SIZE;

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<
    OptionItem,
    OptionFormValues | SizeOptionFormValues
  >({
    open,
    editing: option,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    schema: (isSize ? sizeOptionSchema : optionSchema) as any,
    defaultValues: isSize ? sizeOptionDefaultValues : optionDefaultValues,
    baseEndpoint: "/api/options",
    toFormValues: (item) => ({
      labelI18n: item.labelI18n,
      priceDelta: Number(item.priceDelta),
      meshRef: item.meshRef ?? "",
      stockQuantity: item.inventoryItem?.stock ?? 0,
      ...(isSize ? { beadCount: item.beadCount ?? 1 } : {}),
    }),
    transformCreateBody: (values) => ({ ...values, optionGroupId: groupId }),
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
      title={option ? t("editTitle") : t("addTitle")}
      fields={isSize ? sizeOptionFields : optionFields}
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
