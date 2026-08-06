import type { FieldError } from "react-hook-form";
import type { useTranslations } from "next-intl";
import { FIELD_TYPE } from "@/constants/field-types";
import type { FieldConfig } from "./field-config";

type Translate = ReturnType<typeof useTranslations>;

// build-schema.ts can't call useTranslations() (it runs outside any React/next-intl context), so
// it leaves every zod check message unset. Field wrappers call this instead of rendering
// `fieldState.error.message` directly — it maps the zod issue's `.type` (the check code:
// "too_small", "invalid_type", "invalid_format", "custom") back to a translated string, using
// `config` to disambiguate cases the type code alone doesn't (e.g. NumberField's "too_small" only
// ever means "below config.min", never "missing", since a required-but-empty number fails
// "invalid_type" instead).
export function resolveFieldErrorMessage(
  error: FieldError | undefined,
  config: FieldConfig,
  t: Translate,
): string | undefined {
  if (!error) return undefined;

  switch (config.type) {
    case FIELD_TYPE.TEXT:
    case FIELD_TYPE.TEXTAREA:
      // A cross-field `.refine()` (customer-register's password-length/passwords-match checks)
      // reports as type "custom" here — its `error.message` IS the real, specific message the
      // schema author wrote, not a generic one to translate. Falling through to the required-field
      // message instead (the previous bug) told a customer typing two different passwords that
      // the field was "required" even though it was filled in.
      if (error.type === "custom") return error.message;
      if (config.inputType === "email" && error.type !== "too_small") return t("common.validation.invalidEmail");
      return t("common.validation.required");
    case FIELD_TYPE.SELECT:
      return t("common.validation.requiredSelect");
    case FIELD_TYPE.NUMBER:
      // "too_small" only ever fires when config.min was set (that's the only check that can
      // produce it) — a missing/undefined required number fails "invalid_type" instead.
      if (error.type === "too_small" && config.min !== undefined) {
        return t("common.validation.min", { min: config.min });
      }
      return t("common.validation.requiredNumber");
    case FIELD_TYPE.IMAGE:
      return t("common.validation.requiredImage");
    case FIELD_TYPE.FILE:
      return t("common.validation.requiredFile");
    case FIELD_TYPE.I18N_TEXT:
      return t("common.validation.requiredI18nText");
    case FIELD_TYPE.CHECKBOX:
      return error.message;
    case FIELD_TYPE.DATE:
      return t("common.validation.required");
  }
}
