import { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";

// The permissions field is deliberately not in this list — FieldConfig has no multi-select
// type, so it's rendered separately as a hand-built checkbox grid (permission-checkbox-grid.tsx)
// and merged into the schema below.
export const roleFields: FieldConfig[] = [
  { name: "name", type: FIELD_TYPE.TEXT, labelKey: "admin.settings.roles.fields.name", required: true },
];

// buildDynamicSchema's return type loses per-field literal typing (its shape comes from an
// Object.fromEntries over a generic FieldConfig[]), which would otherwise make `permissions`
// infer as `unknown` through .extend() — declare the real shape explicitly instead.
export interface RoleFormValues {
  name: string;
  permissions: string[];
}

export const roleSchema = buildDynamicSchema(roleFields).extend({
  permissions: z.array(z.string()),
}) as unknown as z.ZodType<RoleFormValues>;

export const roleDefaultValues: RoleFormValues = { name: "", permissions: [] };
