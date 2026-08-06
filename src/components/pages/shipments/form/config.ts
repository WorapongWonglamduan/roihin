import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";
import { ShipmentStatus } from "@/generated/prisma/enums";

const shipmentBaseFields: FieldConfig[] = [
  { name: "courier", type: FIELD_TYPE.TEXT, labelKey: "admin.shipments.fields.courier" },
  { name: "trackingNumber", type: FIELD_TYPE.TEXT, labelKey: "admin.shipments.fields.trackingNumber" },
];

// status' <Select> labels need useTranslations() — same factory precedent as
// products/other/config.ts's getOptionGroupCreateFields and promotions/form/config.ts's
// getPromotionFields.
export function getShipmentFields(statusOptions: { value: string; label: string }[]): FieldConfig[] {
  return [
    ...shipmentBaseFields,
    { name: "status", type: FIELD_TYPE.SELECT, labelKey: "admin.shipments.fields.status", required: true, options: statusOptions },
  ];
}

export const shipmentSchema = buildDynamicSchema(getShipmentFields([]));
export type ShipmentFormValues = z.infer<typeof shipmentSchema>;

export const shipmentDefaultValues: ShipmentFormValues = {
  courier: "",
  trackingNumber: "",
  status: ShipmentStatus.preparing,
};
