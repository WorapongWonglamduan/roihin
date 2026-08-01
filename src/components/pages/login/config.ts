import type { z } from "zod";
import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";

export const loginFields: FieldConfig[] = [
  { name: "email", type: "text", inputType: "email", labelKey: "admin.login.emailLabel", required: true },
  { name: "password", type: "text", inputType: "password", labelKey: "admin.login.passwordLabel", required: true },
];

export const loginSchema = buildDynamicSchema(loginFields);
export type LoginFormValues = z.infer<typeof loginSchema>;

export const loginDefaultValues: LoginFormValues = { email: "", password: "" };
