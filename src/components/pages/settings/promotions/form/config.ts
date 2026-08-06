import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";
import { DiscountType } from "@/generated/prisma/enums";

const promotionBaseFields: FieldConfig[] = [
  { name: "code", type: FIELD_TYPE.TEXT, labelKey: "admin.settings.promotions.fields.code", required: true },
  { name: "description", type: FIELD_TYPE.TEXTAREA, labelKey: "admin.settings.promotions.fields.description" },
  { name: "discountValue", type: FIELD_TYPE.NUMBER, labelKey: "admin.settings.promotions.fields.discountValue", min: 0, required: true },
  { name: "isActive", type: FIELD_TYPE.CHECKBOX, labelKey: "admin.settings.promotions.fields.isActive" },
  { name: "startsAt", type: FIELD_TYPE.DATE, labelKey: "admin.settings.promotions.fields.startsAt" },
  { name: "endsAt", type: FIELD_TYPE.DATE, labelKey: "admin.settings.promotions.fields.endsAt" },
];

// discountType's option labels need useTranslations(), which config.ts can't call (no React/
// next-intl context at module scope) — same factory precedent as products/other/config.ts's
// getOptionGroupCreateFields for the OptionGroup `kind` select.
export function getPromotionFields(discountTypeOptions: { value: string; label: string }[]): FieldConfig[] {
  return [
    ...promotionBaseFields,
    {
      name: "discountType",
      type: FIELD_TYPE.SELECT,
      labelKey: "admin.settings.promotions.fields.discountType",
      required: true,
      options: discountTypeOptions,
    },
  ];
}

// The zod schema shape only depends on field presence/required-ness, not the option labels, so
// this can be built once with a placeholder empty options array.
export const promotionSchema = buildDynamicSchema(getPromotionFields([]));
export type PromotionFormValues = z.infer<typeof promotionSchema>;

export const promotionDefaultValues: PromotionFormValues = {
  code: "",
  description: "",
  discountType: DiscountType.percentage,
  discountValue: 0,
  isActive: true,
  startsAt: "",
  endsAt: "",
};
