"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { OptionGroupKind } from "@/generated/prisma/enums";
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
  group: OptionGroupItem | null;
  onSaved: () => void;
}

export function OptionGroupDialog({ open, onOpenChange, productId, group, onSaved }: OptionGroupDialogProps) {
  const t = useTranslations("admin.products.optionGroups");
  const tCommon = useTranslations("common");
  const isCreate = !group;

  const fields = useMemo(
    () =>
      isCreate
        ? getOptionGroupCreateFields(Object.values(OptionGroupKind).map((value) => ({ value, label: t(`kind.${value}`) })))
        : optionGroupFields,
    [isCreate, t],
  );

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<
    OptionGroupItem,
    OptionGroupFormValues | OptionGroupCreateFormValues
  >({
    open,
    editing: group,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    schema: (isCreate ? optionGroupCreateSchema : optionGroupSchema) as any,
    defaultValues: isCreate ? optionGroupCreateDefaultValues : optionGroupDefaultValues,
    baseEndpoint: "/api/option-groups",
    toFormValues: (item) => ({ nameI18n: item.nameI18n, sortOrder: item.sortOrder }),
    transformCreateBody: (values) => ({ ...values, productId }),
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
