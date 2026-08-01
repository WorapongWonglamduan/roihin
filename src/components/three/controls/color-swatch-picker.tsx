"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getLocalizedField } from "@/lib/i18n/content";
import { stringToColor } from "@/lib/color";
import { cn } from "@/lib/utils";

interface BeadCatalogOption {
  id: string;
  labelI18n: Record<string, string>;
  priceDelta: string;
  meshRef: string | null;
}

interface ColorSwatchPickerProps {
  options: BeadCatalogOption[];
  selectedBeadIndex: number | null;
  currentOptionId: string | null;
  onAssign: (optionId: string) => void;
  onApplyToAll: (optionId: string) => void;
}

export function ColorSwatchPicker({
  options,
  selectedBeadIndex,
  currentOptionId,
  onAssign,
  onApplyToAll,
}: ColorSwatchPickerProps) {
  const locale = useLocale();
  const t = useTranslations("configurator");
  const disabled = selectedBeadIndex === null;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">
        {selectedBeadIndex !== null ? t("editingBead", { index: selectedBeadIndex + 1 }) : t("selectBeadHint")}
      </p>
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
        {options.map((option) => {
          const isCurrent = option.id === currentOptionId;
          return (
            <div key={option.id} className="flex flex-col items-center gap-1">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onAssign(option.id)}
                aria-label={getLocalizedField(option.labelI18n, locale)}
                aria-pressed={isCurrent}
                className={cn(
                  "flex size-10 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-background transition-all disabled:cursor-not-allowed disabled:opacity-40",
                  isCurrent ? "ring-foreground" : "ring-transparent hover:ring-border",
                )}
                style={{ backgroundColor: stringToColor(option.meshRef ?? option.id) }}
              />
              <span className="text-center text-[11px] leading-tight text-muted-foreground">
                {getLocalizedField(option.labelI18n, locale)}
                {Number(option.priceDelta) > 0 ? ` +${option.priceDelta}` : ""}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={disabled}
                className="h-5 px-1 text-[10px]"
                onClick={() => onApplyToAll(option.id)}
              >
                {t("applyToAll")}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
