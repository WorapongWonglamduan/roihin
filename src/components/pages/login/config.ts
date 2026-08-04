import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";

export const loginFields: FieldConfig[] = [
  { name: "email", type: FIELD_TYPE.TEXT, inputType: "email", labelKey: "admin.login.emailLabel", required: true },
  {
    name: "password",
    type: FIELD_TYPE.TEXT,
    inputType: "password",
    labelKey: "admin.login.passwordLabel",
    required: true,
  },
];

export const loginSchema = buildDynamicSchema(loginFields);
export type LoginFormValues = z.infer<typeof loginSchema>;

export const loginDefaultValues: LoginFormValues = { email: "", password: "" };
