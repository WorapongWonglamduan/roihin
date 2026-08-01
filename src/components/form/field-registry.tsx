import type { ComponentType } from "react";
import type { Control } from "react-hook-form";
import type { FieldConfig } from "./field-config";
import { TextField } from "./fields/text-field";
import { NumberField } from "./fields/number-field";
import { SelectField } from "./fields/select-field";
import { CheckboxField } from "./fields/checkbox-field";
import { I18nTextField } from "./fields/i18n-text-field";
import { FileField } from "./fields/file-field";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FieldComponent = ComponentType<{ config: any; control: Control<any> }>;

export const fieldRegistry: Record<FieldConfig["type"], FieldComponent> = {
  text: TextField,
  textarea: TextField,
  number: NumberField,
  select: SelectField,
  checkbox: CheckboxField,
  i18nText: I18nTextField,
  image: FileField,
  file: FileField,
};
