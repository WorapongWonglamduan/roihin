"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { CheckboxFieldConfig } from "@/components/form/field-config";

export function CheckboxField({
  config,
  control,
}: {
  config: CheckboxFieldConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
}) {
  const t = useTranslations();

  return (
    <Controller
      name={config.name}
      control={control}
      render={({ field }) => (
        <div className="flex items-center gap-2">
          <Checkbox
            id={config.name}
            checked={Boolean(field.value)}
            onCheckedChange={field.onChange}
          />
          <Label htmlFor={config.name}>{t(config.labelKey)}</Label>
        </div>
      )}
    />
  );
}
