import { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";
import { locales } from "@/i18n/locales";
import { PRODUCT_TYPE, type ProductTypeValue } from "@/constants/product-types";

export const productFields: FieldConfig[] = [
  { name: "nameI18n", type: FIELD_TYPE.I18N_TEXT, labelKey: "admin.products.fields.name", required: true },
  { name: "slug", type: FIELD_TYPE.TEXT, labelKey: "admin.products.fields.slug", required: true },
  {
    name: "descriptionI18n",
    type: FIELD_TYPE.I18N_TEXT,
    labelKey: "admin.products.fields.description",
    multiline: true,
  },
  { name: "basePrice", type: FIELD_TYPE.NUMBER, labelKey: "admin.products.fields.basePrice", min: 0, required: true },
  { name: "isActive", type: FIELD_TYPE.CHECKBOX, labelKey: "admin.products.fields.isActive" },
  // Independent of whether the product has customization Options — some option-based products
  // still don't need a 3D model. Images/models themselves are managed via MediaManager once the
  // product exists, not as fields on this base form.
  { name: "requiresModel", type: FIELD_TYPE.CHECKBOX, labelKey: "admin.products.fields.requiresModel" },
];

// `type` is deliberately not in productFields above — FieldConfig has no card-selector type, so
// it's rendered separately as a hand-built control (product-type-selector.tsx) and merged into
// the schema below, same pattern as roles/form/config.ts's `permissions`. buildDynamicSchema's
// return type would otherwise infer `type` as `unknown` through .extend() — declare the real
// shape explicitly instead.
export interface ProductFormValues {
  nameI18n: Record<string, string>;
  slug: string;
  descriptionI18n: Record<string, string>;
  basePrice: number;
  isActive: boolean;
  requiresModel: boolean;
  type: ProductTypeValue;
}

export const productSchema = buildDynamicSchema(productFields).extend({
  type: z.enum([PRODUCT_TYPE.SIMPLE, PRODUCT_TYPE.VARIANT, PRODUCT_TYPE.CONFIGURATOR]),
}) as unknown as z.ZodType<ProductFormValues>;

export const productDefaultValues: ProductFormValues = {
  nameI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  slug: "",
  descriptionI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  basePrice: 0,
  isActive: true,
  requiresModel: true,
  type: PRODUCT_TYPE.SIMPLE,
};
