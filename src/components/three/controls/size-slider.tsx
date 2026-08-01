"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getLocalizedField } from "@/lib/i18n/content";

interface SizeOption {
  id: string;
  labelI18n: Record<string, string>;
  beadCount: number | null;
}

interface SizeSliderProps {
  options: SizeOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

// Despite the filename (kept to match this project's originally planned control set), sizes are
// a small fixed set with a hard bead-count consequence per choice — a segmented button group
// communicates that better than a slider widget, which would visually imply free/continuous
// adjustment that isn't actually offered.
export function SizeSlider({ options, selectedId, onSelect }: SizeSliderProps) {
  const locale = useLocale();
  const t = useTranslations("configurator");

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option.id}
          variant={selectedId === option.id ? "default" : "outline"}
          size="sm"
          onClick={() => onSelect(option.id)}
        >
          {getLocalizedField(option.labelI18n, locale)}
          {option.beadCount != null ? ` · ${t("beadCountSuffix", { count: option.beadCount })}` : ""}
        </Button>
      ))}
    </div>
  );
}
