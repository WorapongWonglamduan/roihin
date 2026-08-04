import { buildDynamicSchema } from "@/components/form/build-schema";
import type { FieldConfig } from "@/components/form/field-config";
import { FIELD_TYPE } from "@/constants/field-types";

export const registerFields: FieldConfig[] = [
  { name: "name", type: FIELD_TYPE.TEXT, labelKey: "shop.register.nameLabel" },
  {
    name: "email",
    type: FIELD_TYPE.TEXT,
    inputType: "email",
    labelKey: "shop.register.emailLabel",
    required: true,
  },
  {
    name: "password",
    type: FIELD_TYPE.TEXT,
    inputType: "password",
    autoComplete: "new-password",
    labelKey: "shop.register.passwordLabel",
    required: true,
  },
  {
    name: "confirmPassword",
    type: FIELD_TYPE.TEXT,
    inputType: "password",
    autoComplete: "new-password",
    labelKey: "shop.register.confirmPasswordLabel",
    required: true,
  },
];

// buildDynamicSchema's shape is built via Object.fromEntries, so zod infers each field's output
// as `unknown` — fine for react-hook-form (which only needs a validator), but not for the
// property access below, so this form declares its own concrete value type instead of z.infer.
export interface RegisterFormValues {
  name?: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export const registerSchema = buildDynamicSchema(registerFields)
  .refine((data) => (data as unknown as RegisterFormValues).password.length >= 8, {
    // Rendered as-is by TextField (fieldState.error.message, no i18n lookup) — same limitation
    // this pipeline already has for e.g. z.email()'s built-in "Invalid email" message.
    message: "Password must be at least 8 characters",
    path: ["password"],
  })
  .refine(
    (data) => {
      const values = data as unknown as RegisterFormValues;
      return values.password === values.confirmPassword;
    },
    { message: "Passwords do not match", path: ["confirmPassword"] },
  );

export const registerDefaultValues: RegisterFormValues = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};
