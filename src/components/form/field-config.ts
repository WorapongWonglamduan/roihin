export interface BaseFieldConfig {
  name: string;
  labelKey: string;
  required?: boolean;
}

export interface TextFieldConfig extends BaseFieldConfig {
  type: "text" | "textarea";
  inputType?: "text" | "email" | "password";
}

export interface NumberFieldConfig extends BaseFieldConfig {
  type: "number";
  min?: number;
  step?: number;
}

export interface SelectFieldConfig extends BaseFieldConfig {
  type: "select";
  options: { value: string; label: string }[];
}

export interface CheckboxFieldConfig extends BaseFieldConfig {
  type: "checkbox";
}

export interface I18nTextFieldConfig extends BaseFieldConfig {
  type: "i18nText";
  multiline?: boolean;
}

export interface FileFieldConfig extends BaseFieldConfig {
  type: "image" | "file";
  accept?: string;
}

export type FieldConfig =
  | TextFieldConfig
  | NumberFieldConfig
  | SelectFieldConfig
  | CheckboxFieldConfig
  | I18nTextFieldConfig
  | FileFieldConfig;
