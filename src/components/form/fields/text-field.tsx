"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { TextFieldConfig } from "@/components/form/field-config";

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
            <Textarea id={config.name} {...field} value={field.value ?? ""} />
          ) : (
            <Input
              id={config.name}
              type={config.inputType ?? "text"}
              autoComplete={config.inputType === "password" ? "current-password" : config.inputType}
              {...field}
              value={field.value ?? ""}
            />
          )}
          {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
        </div>
      )}
    />
  );
}
