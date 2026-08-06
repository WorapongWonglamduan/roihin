import { z } from "zod";
import { FIELD_TYPE } from "@/constants/field-types";
import { locales } from "@/i18n/locales";
import type { FieldConfig } from "./field-config";

// No custom messages here — this module builds the zod schema at import time, outside any
// React/next-intl context, so it can't call useTranslations(). Field wrappers never render
// `fieldState.error.message` directly for this reason; they translate via each error's `.type`
// (the zod issue code) through resolveFieldErrorMessage (./field-error-message.ts), which has
// render-time access to useTranslations(). The `type: "custom"` on the i18nText refine below is
// what that resolver keys on for its message, so its own text here is otherwise unused.
function fieldToSchema(config: FieldConfig): z.ZodTypeAny {
  switch (config.type) {
    case FIELD_TYPE.TEXT:
    case FIELD_TYPE.TEXTAREA: {
      const schema = config.inputType === "email" ? z.email() : z.string();
      return config.required ? schema.min(1) : schema.optional();
    }
    case FIELD_TYPE.IMAGE:
    case FIELD_TYPE.FILE: {
      const schema = z.string();
      return config.required ? schema.min(1) : schema.optional();
    }
    case FIELD_TYPE.NUMBER: {
      let schema = z.number();
      if (config.min !== undefined) schema = schema.min(config.min);
      return config.required ? schema : schema.optional();
    }
    case FIELD_TYPE.SELECT: {
      const schema = z.string();
      return config.required ? schema.min(1) : schema.optional();
    }
    case FIELD_TYPE.CHECKBOX:
      return z.boolean().optional();
    case FIELD_TYPE.DATE: {
      const schema = z.string();
      return config.required ? schema.min(1) : schema.optional();
    }
    case FIELD_TYPE.I18N_TEXT: {
      const shape = Object.fromEntries(locales.map((locale) => [locale, z.string().optional()]));
      const schema = z.object(shape);
      if (!config.required) return schema;
      return schema.refine((value) => Object.values(value).some((v) => typeof v === "string" && v.trim().length > 0));
    }
  }
}

export function buildDynamicSchema(fields: FieldConfig[]) {
  const shape = Object.fromEntries(fields.map((config) => [config.name, fieldToSchema(config)]));
  return z.object(shape);
}
