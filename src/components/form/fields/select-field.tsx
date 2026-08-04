"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { SelectFieldConfig } from "@/components/form/field-config";
import { resolveFieldErrorMessage } from "@/components/form/field-error-message";

export function SelectField({
  config,
  control,
}: {
  config: SelectFieldConfig;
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
          <Label>{t(config.labelKey)}</Label>
          <Select items={config.options} value={field.value ?? null} onValueChange={field.onChange}>
            <SelectTrigger
              className="w-full"
              aria-invalid={Boolean(fieldState.error)}
              aria-describedby={fieldState.error ? `${config.name}-error` : undefined}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {config.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
