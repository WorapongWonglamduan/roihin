import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";
import { locales } from "@/i18n/locales";

export const optionGroupFields: FieldConfig[] = [
  {
    name: "nameI18n",
    type: FIELD_TYPE.I18N_TEXT,
    labelKey: "admin.products.optionGroups.fields.name",
    required: true,
  },
  {
    name: "sortOrder",
    type: FIELD_TYPE.NUMBER,
    labelKey: "admin.products.optionGroups.fields.sortOrder",
  },
];

// Edit mode: kind is immutable after creation (see OptionGroupKind in schema.prisma), so the
// edit form never includes it.
export const optionGroupSchema = buildDynamicSchema(optionGroupFields);
export type OptionGroupFormValues = z.infer<typeof optionGroupSchema>;

export const optionGroupDefaultValues: OptionGroupFormValues = {
  nameI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  sortOrder: 0,
};

// Create mode adds a `kind` select. Labels need useTranslations(), so the field list is built by
// the caller (which has hook access) via this factory rather than a static export — same
// precedent as the OrderStatus <Select> in orders/detail/index.tsx.
export function getOptionGroupCreateFields(
  kindOptions: { value: string; label: string }[],
): FieldConfig[] {
  return [
    ...optionGroupFields,
    {
      name: "kind",
      type: FIELD_TYPE.SELECT,
      labelKey: "admin.products.optionGroups.fields.kind",
      required: true,
      options: kindOptions,
    },
  ];
}

// The zod schema shape only depends on field presence/required-ness, not the actual option
// labels, so this can be built once with a placeholder empty options array.
export const optionGroupCreateSchema = buildDynamicSchema(
  getOptionGroupCreateFields([]),
);
export type OptionGroupCreateFormValues = z.infer<
  typeof optionGroupCreateSchema
>;

export const optionGroupCreateDefaultValues: OptionGroupCreateFormValues = {
  ...optionGroupDefaultValues,
  kind: "WHOLE_PIECE",
};

export const optionFields: FieldConfig[] = [
  {
    name: "labelI18n",
    type: FIELD_TYPE.I18N_TEXT,
    labelKey: "admin.products.options.fields.label",
    required: true,
  },
  {
    name: "priceDelta",
    type: FIELD_TYPE.NUMBER,
    labelKey: "admin.products.options.fields.priceDelta",
  },
  {
    name: "meshRef",
    type: FIELD_TYPE.TEXT,
    labelKey: "admin.products.options.fields.meshRef",
  },
];

export const optionSchema = buildDynamicSchema(optionFields);
export type OptionFormValues = z.infer<typeof optionSchema>;

export const optionDefaultValues: OptionFormValues = {
  labelI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  priceDelta: 0,
  meshRef: "",
};

// Options belonging to a SIZE-kind group additionally carry how many bead positions that size has.
export const sizeOptionFields: FieldConfig[] = [
  ...optionFields,
  {
    name: "beadCount",
    type: FIELD_TYPE.NUMBER,
    labelKey: "admin.products.options.fields.beadCount",
    required: true,
    min: 1,
  },
];

export const sizeOptionSchema = buildDynamicSchema(sizeOptionFields);
export type SizeOptionFormValues = z.infer<typeof sizeOptionSchema>;

export const sizeOptionDefaultValues: SizeOptionFormValues = {
  ...optionDefaultValues,
  beadCount: 1,
};
