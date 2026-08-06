import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";
import { UPLOAD_PURPOSE } from "@/constants/upload-purpose";

export const shippingAddressFields: FieldConfig[] = [
  { name: "recipientName", type: FIELD_TYPE.TEXT, labelKey: "shop.checkout.recipientName", required: true },
  { name: "phone", type: FIELD_TYPE.TEXT, labelKey: "shop.checkout.phone", required: true },
  { name: "addressLine", type: FIELD_TYPE.TEXTAREA, labelKey: "shop.checkout.addressLine", required: true },
  { name: "district", type: FIELD_TYPE.TEXT, labelKey: "shop.checkout.district", required: true },
  { name: "province", type: FIELD_TYPE.TEXT, labelKey: "shop.checkout.province", required: true },
  { name: "postalCode", type: FIELD_TYPE.TEXT, labelKey: "shop.checkout.postalCode", required: true },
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

export const paymentSlipFields: FieldConfig[] = [
  {
    name: "paymentSlipUrl",
    type: FIELD_TYPE.IMAGE,
    purpose: UPLOAD_PURPOSE.PAYMENT_SLIP,
    labelKey: "shop.checkout.slipUpload.fieldLabel",
    required: true,
  },
];

export const paymentSlipSchema = buildDynamicSchema(paymentSlipFields);
export type PaymentSlipValues = z.infer<typeof paymentSlipSchema>;

export const paymentSlipDefaultValues: PaymentSlipValues = { paymentSlipUrl: "" };
