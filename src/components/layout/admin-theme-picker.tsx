"use client";

import { useState } from "react";
import { Palette, Pipette } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ADMIN_COLOR_THEME_OPTIONS, type AdminColorTheme } from "@/constants/admin-color-themes";
import { useAdminThemeStore } from "@/stores/useAdminThemeStore";

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

function Swatch({
  selected,
  onClick,
  style,
  children,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        "flex size-7 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-popover transition-all",
        selected ? "ring-foreground" : "ring-transparent hover:ring-border",
      )}
    >
      <span
        className="flex size-6 items-center justify-center rounded-full text-background"
        style={style}
      >
        {children}
      </span>
    </button>
  );
}

export function AdminThemePicker() {
  const t = useTranslations("admin.themePicker");
  const { colorTheme, customColor, setColorTheme, setCustomColor } = useAdminThemeStore();
  const [hexInput, setHexInput] = useState(customColor);

  function commitHex(value: string) {
    const normalized = value.startsWith("#") ? value : `#${value}`;
    if (HEX_PATTERN.test(normalized)) {
      setCustomColor(normalized);
    }
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            aria-label={t("trigger")}
            className="w-full justify-start gap-2 px-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2!"
          />
        }
      >
        <Palette className="size-4 shrink-0" />
        <span className="group-data-[collapsible=icon]:hidden">{t("trigger")}</span>
      </PopoverTrigger>
      <PopoverContent side="right" align="end" className="w-64">
        <p className="px-1 text-xs font-medium text-muted-foreground">{t("title")}</p>
        <div className="grid grid-cols-6 gap-2 p-1">
          {ADMIN_COLOR_THEME_OPTIONS.map((option) => (
            <Swatch
              key={option.value}
              label={option.label}
              selected={colorTheme === option.value}
              style={{ backgroundColor: option.swatch }}
              onClick={() => setColorTheme(option.value as AdminColorTheme)}
            />
          ))}
          <Swatch
            label={t("custom")}
            selected={colorTheme === "custom"}
            style={colorTheme === "custom" ? { backgroundColor: customColor } : undefined}
            onClick={() => commitHex(hexInput)}
          >
            {colorTheme !== "custom" && <Pipette className="size-3.5" />}
          </Swatch>
        </div>

        {colorTheme === "custom" && (
          <div className="flex items-center gap-2 p-1">
            <input
              type="color"
              value={customColor}
              onChange={(e) => {
                setHexInput(e.target.value);
                setCustomColor(e.target.value);
              }}
              className="size-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
              aria-label={t("custom")}
            />
            <Input
              value={hexInput}
              onChange={(e) => setHexInput(e.target.value)}
              onBlur={(e) => commitHex(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitHex(hexInput);
              }}
              placeholder={t("customPlaceholder")}
              className="h-8 flex-1 font-mono text-xs"
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
