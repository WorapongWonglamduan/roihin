import { z } from "zod";
import { locales } from "@/i18n/locales";
import type { FieldConfig } from "./field-config";

function fieldToSchema(config: FieldConfig): z.ZodTypeAny {
  switch (config.type) {
    case "text":
    case "textarea": {
      const schema = config.inputType === "email" ? z.email() : z.string();
      return config.required ? schema.min(1) : schema.optional();
    }
    case "image":
    case "file": {
      const schema = z.string();
      return config.required ? schema.min(1) : schema.optional();
    }
    case "number": {
      let schema = z.number();
      if (config.min !== undefined) schema = schema.min(config.min);
      return config.required ? schema : schema.optional();
    }
    case "select": {
      const schema = z.string();
      return config.required ? schema.min(1) : schema.optional();
    }
    case "checkbox":
      return z.boolean().optional();
    case "i18nText": {
      const shape = Object.fromEntries(locales.map((locale) => [locale, z.string().optional()]));
      const schema = z.object(shape);
      if (!config.required) return schema;
      return schema.refine(
        (value) => Object.values(value).some((v) => typeof v === "string" && v.trim().length > 0),
        { message: "ต้องกรอกอย่างน้อยหนึ่งภาษา" },
      );
    }
  }
}

export function buildDynamicSchema(fields: FieldConfig[]) {
  const shape = Object.fromEntries(fields.map((config) => [config.name, fieldToSchema(config)]));
  return z.object(shape);
}
