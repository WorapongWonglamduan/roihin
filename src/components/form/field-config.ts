import { FIELD_TYPE } from "@/constants/field-types";
import type { UploadPurpose } from "@/constants/upload-purpose";

export interface BaseFieldConfig {
  name: string;
  labelKey: string;
  required?: boolean;
}

export interface TextFieldConfig extends BaseFieldConfig {
  type: typeof FIELD_TYPE.TEXT | typeof FIELD_TYPE.TEXTAREA;
  inputType?: "text" | "email" | "password";
  // Overrides the default derived from inputType (see text-field.tsx) — needed for a signup
  // form's new/confirm-password fields, which must be "new-password" (not "current-password")
  // so password managers/mobile autofill offer to generate one instead of suggesting an old
  // saved password.
  autoComplete?: string;
}

export interface NumberFieldConfig extends BaseFieldConfig {
  type: typeof FIELD_TYPE.NUMBER;
  min?: number;
  step?: number;
}

export interface SelectFieldConfig extends BaseFieldConfig {
  type: typeof FIELD_TYPE.SELECT;
  options: { value: string; label: string }[];
}

export interface CheckboxFieldConfig extends BaseFieldConfig {
  type: typeof FIELD_TYPE.CHECKBOX;
}

export interface I18nTextFieldConfig extends BaseFieldConfig {
  type: typeof FIELD_TYPE.I18N_TEXT;
  multiline?: boolean;
}

export interface FileFieldConfig extends BaseFieldConfig {
  type: typeof FIELD_TYPE.IMAGE | typeof FIELD_TYPE.FILE;
  accept?: string;
  // Defaults to "media" (staff, products.edit) in the upload route — set to "payment-slip" for
  // customer-facing uploads like the checkout payment slip.
  purpose?: UploadPurpose;
}

// Value is a plain "yyyy-MM-dd" string (native <input type="date"> format) — same "just a
// string" shape as every other field, no Date object handling required of callers.
export interface DateFieldConfig extends BaseFieldConfig {
  type: typeof FIELD_TYPE.DATE;
  min?: string;
  max?: string;
}

export type FieldConfig =
  | TextFieldConfig
  | NumberFieldConfig
  | SelectFieldConfig
  | CheckboxFieldConfig
  | I18nTextFieldConfig
  | FileFieldConfig
  | DateFieldConfig;
