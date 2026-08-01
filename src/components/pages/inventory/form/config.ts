import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { locales } from "@/i18n/locales";

export const inventoryFields: FieldConfig[] = [
  { name: "nameI18n", type: "i18nText", labelKey: "admin.inventory.fields.name", required: true },
  { name: "stock", type: "number", labelKey: "admin.inventory.fields.stock", min: 0, required: true },
];

export const inventorySchema = buildDynamicSchema(inventoryFields);
export type InventoryFormValues = z.infer<typeof inventorySchema>;

export const inventoryDefaultValues: InventoryFormValues = {
  nameI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  stock: 0,
};
