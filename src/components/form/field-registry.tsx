import type { ComponentType } from "react";
import type { Control } from "react-hook-form";
import { FIELD_TYPE } from "@/constants/field-types";
import type { FieldConfig } from "./field-config";
import { TextField } from "./fields/text-field";
import { NumberField } from "./fields/number-field";
import { SelectField } from "./fields/select-field";
import { CheckboxField } from "./fields/checkbox-field";
import { I18nTextField } from "./fields/i18n-text-field";
import { FileField } from "./fields/file-field";
import { DateField } from "./fields/date-field";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FieldComponent = ComponentType<{ config: any; control: Control<any> }>;

export const fieldRegistry: Record<FieldConfig["type"], FieldComponent> = {
  [FIELD_TYPE.TEXT]: TextField,
  [FIELD_TYPE.TEXTAREA]: TextField,
  [FIELD_TYPE.NUMBER]: NumberField,
  [FIELD_TYPE.SELECT]: SelectField,
  [FIELD_TYPE.CHECKBOX]: CheckboxField,
  [FIELD_TYPE.I18N_TEXT]: I18nTextField,
  [FIELD_TYPE.IMAGE]: FileField,
  [FIELD_TYPE.FILE]: FileField,
  [FIELD_TYPE.DATE]: DateField,
};
