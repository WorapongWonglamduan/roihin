"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { NumberFieldConfig } from "@/components/form/field-config";
import { resolveFieldErrorMessage } from "@/components/form/field-error-message";

export function NumberField({
  config,
  control,
}: {
  config: NumberFieldConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
}) {
  const t = useTranslations();

  return (
    <Controller
      name={config.name}
      control={control}
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={config.name}>{t(config.labelKey)}</Label>
          <Input
            id={config.name}
            type="number"
            min={config.min}
            step={config.step ?? "any"}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? `${config.name}-error` : undefined}
            value={field.value ?? ""}
            onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
          />
          {fieldState.error && (
            <p id={`${config.name}-error`} className="text-sm text-destructive">
              {resolveFieldErrorMessage(fieldState.error, config, t)}
            </p>
          )}
        </div>
      )}
    />
  );
}
