"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { locales } from "@/i18n/locales";
import type { I18nTextFieldConfig } from "@/components/form/field-config";
import { resolveFieldErrorMessage } from "@/components/form/field-error-message";

export function I18nTextField({
  config,
  control,
}: {
  config: I18nTextFieldConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
}) {
  const t = useTranslations();

  return (
    <Controller
      name={config.name}
      control={control}
      render={({ field, fieldState }) => {
        const value = (field.value ?? {}) as Record<string, string>;

        return (
          <div className="flex flex-col gap-1.5">
            <Label>{t(config.labelKey)}</Label>
            <Tabs defaultValue={locales[0]}>
              <TabsList>
                {locales.map((locale) => (
                  <TabsTrigger key={locale} value={locale}>
                    {locale.toUpperCase()}
                  </TabsTrigger>
                ))}
              </TabsList>
              {locales.map((locale) => (
                <TabsContent key={locale} value={locale}>
                  {config.multiline ? (
                    <Textarea
                      value={value[locale] ?? ""}
                      onChange={(e) => field.onChange({ ...value, [locale]: e.target.value })}
                    />
                  ) : (
                    <Input
                      value={value[locale] ?? ""}
                      onChange={(e) => field.onChange({ ...value, [locale]: e.target.value })}
                    />
                  )}
                </TabsContent>
              ))}
            </Tabs>
            {fieldState.error && (
              <p className="text-sm text-destructive">{resolveFieldErrorMessage(fieldState.error, config, t)}</p>
            )}
          </div>
        );
      }}
    />
  );
}
