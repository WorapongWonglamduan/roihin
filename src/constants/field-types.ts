export const FIELD_TYPE = {
  TEXT: "text",
  TEXTAREA: "textarea",
  NUMBER: "number",
  SELECT: "select",
  CHECKBOX: "checkbox",
  I18N_TEXT: "i18nText",
  IMAGE: "image",
  FILE: "file",
  DATE: "date",
} as const;

export type FieldType = (typeof FIELD_TYPE)[keyof typeof FIELD_TYPE];
