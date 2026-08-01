import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { locales } from "@/i18n/locales";

export const productFields: FieldConfig[] = [
  { name: "nameI18n", type: "i18nText", labelKey: "admin.products.fields.name", required: true },
  { name: "slug", type: "text", labelKey: "admin.products.fields.slug", required: true },
  { name: "descriptionI18n", type: "i18nText", labelKey: "admin.products.fields.description", multiline: true },
  { name: "basePrice", type: "number", labelKey: "admin.products.fields.basePrice", min: 0, required: true },
  { name: "modelUrl", type: "file", labelKey: "admin.products.fields.modelUrl", accept: ".glb", required: true },
  { name: "coverImageUrl", type: "image", labelKey: "admin.products.fields.coverImageUrl", accept: "image/*" },
  { name: "isActive", type: "checkbox", labelKey: "admin.products.fields.isActive" },
  // For "plain" products with no customization options — the only way such a product can track
  // its own stock, since Options are the only other thing that can link to an InventoryItem.
  // Left blank means "don't track stock for this product" — the common case for customizable
  // products, which track stock per-material via their Options instead. Any value (including 0)
  // means the server auto-creates/updates a linked InventoryItem from this quantity.
  { name: "stockQuantity", type: "number", labelKey: "admin.products.fields.stockQuantity", min: 0 },
];

export const productSchema = buildDynamicSchema(productFields);
export type ProductFormValues = z.infer<typeof productSchema>;

export const productDefaultValues: ProductFormValues = {
  nameI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  slug: "",
  descriptionI18n: Object.fromEntries(locales.map((locale) => [locale, ""])),
  basePrice: 0,
  modelUrl: "",
  coverImageUrl: "",
  isActive: true,
  stockQuantity: undefined,
};
