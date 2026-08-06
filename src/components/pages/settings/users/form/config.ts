import { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";

// roleIds is deliberately not in this list — same reasoning as roles/form/config.ts's
// permissions field: no multi-select FieldConfig type, so it's a hand-built checkbox list
// (role-checkbox-list.tsx) merged into the schema below.
//
// Password is required on create, optional on edit (blank = leave unchanged) — that's a
// per-call decision, so this is a function rather than a static array like every other config.ts.
export function getUserFields(isEdit: boolean): FieldConfig[] {
  return [
    { name: "email", type: FIELD_TYPE.TEXT, inputType: "email", labelKey: "admin.settings.users.fields.email", required: true },
    { name: "name", type: FIELD_TYPE.TEXT, labelKey: "admin.settings.users.fields.name", required: true },
    {
      name: "password",
      type: FIELD_TYPE.TEXT,
      inputType: "password",
      autoComplete: "new-password",
      labelKey: isEdit ? "admin.settings.users.fields.newPassword" : "admin.settings.users.fields.password",
      required: !isEdit,
    },
    { name: "isActive", type: FIELD_TYPE.CHECKBOX, labelKey: "admin.settings.users.fields.isActive" },
  ];
}

// See roles/form/config.ts's RoleFormValues comment — same reasoning for declaring this
// explicitly instead of inferring through buildDynamicSchema's loosely-typed shape.
export interface UserFormValues {
  email: string;
  name: string;
  password: string;
  isActive: boolean;
  roleIds: string[];
}

export function getUserSchema(isEdit: boolean) {
  return buildDynamicSchema(getUserFields(isEdit)).extend({ roleIds: z.array(z.string()) }) as unknown as z.ZodType<UserFormValues>;
}

export const userDefaultValues: UserFormValues = {
  email: "",
  name: "",
  password: "",
  isActive: true,
  roleIds: [],
};
