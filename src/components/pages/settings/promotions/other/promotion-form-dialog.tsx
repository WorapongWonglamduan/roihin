"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { DiscountType } from "@/generated/prisma/enums";
import { getPromotionFields, promotionSchema, promotionDefaultValues, type PromotionFormValues } from "../form/config";
import type { PromotionListItem } from "../list/helper";

export function PromotionFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: PromotionListItem | null;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.settings.promotions");
  const tCommon = useTranslations("common");

  const discountTypeOptions = [
    { value: DiscountType.percentage, label: t("discountType.percentage") },
    { value: DiscountType.fixed_amount, label: t("discountType.fixed_amount") },
  ];

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<PromotionListItem, PromotionFormValues>({
    open,
    editing,
    schema: promotionSchema,
    defaultValues: promotionDefaultValues,
    baseEndpoint: "/api/promotions",
    toFormValues: (item) => ({
      code: item.code,
      description: item.description ?? "",
      discountType: item.discountType,
      discountValue: Number(item.discountValue),
      isActive: item.isActive,
      startsAt: item.startsAt ? item.startsAt.slice(0, 10) : "",
      endsAt: item.endsAt ? item.endsAt.slice(0, 10) : "",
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
      fields={getPromotionFields(discountTypeOptions)}
      control={control}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={submit}
      saveLabel={t("save")}
      savingLabel={t("saving")}
      cancelLabel={t("cancel")}
      contentClassName="sm:max-w-lg max-h-[85vh] overflow-y-auto"
    />
  );
}
