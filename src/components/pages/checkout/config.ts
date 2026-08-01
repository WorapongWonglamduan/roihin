import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";

export const shippingAddressFields: FieldConfig[] = [
  { name: "recipientName", type: "text", labelKey: "shop.checkout.recipientName", required: true },
  { name: "phone", type: "text", labelKey: "shop.checkout.phone", required: true },
  { name: "addressLine", type: "textarea", labelKey: "shop.checkout.addressLine", required: true },
  { name: "district", type: "text", labelKey: "shop.checkout.district", required: true },
  { name: "province", type: "text", labelKey: "shop.checkout.province", required: true },
  { name: "postalCode", type: "text", labelKey: "shop.checkout.postalCode", required: true },
];

export const shippingAddressSchema = buildDynamicSchema(shippingAddressFields);
export type ShippingAddressValues = z.infer<typeof shippingAddressSchema>;

export const shippingAddressDefaultValues: ShippingAddressValues = {
  recipientName: "",
  phone: "",
  addressLine: "",
  district: "",
  province: "",
  postalCode: "",
};
