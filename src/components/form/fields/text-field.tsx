"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { TextFieldConfig } from "@/components/form/field-config";
import { resolveFieldErrorMessage } from "@/components/form/field-error-message";

export function TextField({
  config,
  control,
}: {
  config: TextFieldConfig;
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
          {config.type === "textarea" ? (
            <Textarea
              id={config.name}
              aria-invalid={Boolean(fieldState.error)}
              aria-describedby={fieldState.error ? `${config.name}-error` : undefined}
              {...field}
              value={field.value ?? ""}
            />
          ) : (
            <Input
              id={config.name}
              type={config.inputType ?? "text"}
              autoComplete={
                config.autoComplete ?? (config.inputType === "password" ? "current-password" : config.inputType)
              }
              aria-invalid={Boolean(fieldState.error)}
              aria-describedby={fieldState.error ? `${config.name}-error` : undefined}
              {...field}
              value={field.value ?? ""}
            />
          )}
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
