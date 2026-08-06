import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";
import { locales } from "@/i18n/locales";

export const inventoryFields: FieldConfig[] = [
  { name: "nameI18n", type: FIELD_TYPE.I18N_TEXT, labelKey: "admin.inventory.fields.name", required: true },
  { name: "stock", type: FIELD_TYPE.NUMBER, labelKey: "admin.inventory.fields.stock", min: 0, required: true },
  // Blank = fall back to the global LOW_STOCK_THRESHOLD constant (see get-stats.ts / inventory
  // list badge) — not required, so an empty field submits as undefined, saved as null.
  { name: "lowStockThreshold", type: FIELD_TYPE.NUMBER, labelKey: "admin.inventory.fields.lowStockThreshold", min: 0 },
];

export const inventorySchema = buildDynamicSchema(inventoryFields);
export type InventoryFormValues = z.infer<typeof inventorySchema>;

export const inventoryDefaultValues: InventoryFormValues = {
  nameI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  stock: 0,
  lowStockThreshold: undefined,
};
