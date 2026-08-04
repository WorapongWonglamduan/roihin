import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";
import { locales } from "@/i18n/locales";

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
  // still don't need a 3D model. Images/models themselves are managed via ProductMediaManager
  // once the product exists (see form/index.tsx), not as fields on this base form.
  { name: "requiresModel", type: FIELD_TYPE.CHECKBOX, labelKey: "admin.products.fields.requiresModel" },
  // Every product gets its own InventoryItem at creation, no exceptions — the server
  // auto-creates it from this quantity. This is exclusive with option-level stock, not additive:
  // once the product gains its first material-bearing Option (BEAD_CATALOG/WHOLE_PIECE kind),
  // POST /api/options deletes this row and stock tracking moves entirely to the per-option
  // InventoryItems (see productFieldsStockTracked below, used instead once that's happened).
  {
    name: "stockQuantity",
    type: FIELD_TYPE.NUMBER,
    labelKey: "admin.products.fields.stockQuantity",
    required: true,
    min: 0,
  },
];

export const productSchema = buildDynamicSchema(productFields);
export type ProductFormValues = z.infer<typeof productSchema>;

// Edit mode, once the product has gained option-level stock (see helper.ts's
// `tracksStockViaOptions`) — same fields minus stockQuantity, which no longer applies.
export const productFieldsStockTracked: FieldConfig[] = productFields.filter(
  (field) => field.name !== "stockQuantity",
);

export const productDefaultValues: ProductFormValues = {
  nameI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  slug: "",
  descriptionI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  basePrice: 0,
  isActive: true,
  requiresModel: true,
  stockQuantity: 0,
};
