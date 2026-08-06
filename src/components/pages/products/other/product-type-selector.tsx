"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Box, Package, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRODUCT_TYPE, type ProductTypeValue } from "@/constants/product-types";
import type { ProductFormValues } from "../form/config";

const TYPE_OPTIONS: { value: ProductTypeValue; icon: typeof Package }[] = [
  { value: PRODUCT_TYPE.SIMPLE, icon: Package },
  { value: PRODUCT_TYPE.VARIANT, icon: SlidersHorizontal },
  { value: PRODUCT_TYPE.CONFIGURATOR, icon: Box },
];

// Create-time only — rendered in Phase 1 of ProductManageDialog, before the product exists.
// Bound via Controller (not a FieldConfig) since three illustrated cards don't fit the generic
// dynamic-form field shapes, same reasoning as roles/form/permission-checkbox-grid.tsx.
export function ProductTypeSelector({ control }: { control: Control<ProductFormValues> }) {
  const t = useTranslations("admin.products.type");

  return (
    <Controller
      name="type"
      control={control}
      render={({ field }) => (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{t("label")}</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {TYPE_OPTIONS.map(({ value, icon: Icon }) => {
              const isSelected = field.value === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => field.onChange(value)}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors",
                    isSelected ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/50",
                  )}
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="size-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium">{t(`${value}.title`)}</span>
                  <span className="text-xs text-muted-foreground">{t(`${value}.description`)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    />
  );
}
