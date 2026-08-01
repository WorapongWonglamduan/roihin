"use client";

import { useEffect } from "react";
import { useAdminThemeStore } from "@/stores/useAdminThemeStore";

const CUSTOM_PROPERTIES = [
  "--primary",
  "--primary-foreground",
  "--ring",
  "--chart-1",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--sidebar-ring",
] as const;

function hexToRgb(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

/** Picks a readable near-black or near-white foreground for a given hex background. */
function contrastForeground(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "oklch(0.145 0 0)" : "oklch(0.985 0 0)";
}

function applyCustomColor(hex: string) {
  const root = document.documentElement.style;
  const foreground = contrastForeground(hex);
  root.setProperty("--primary", hex);
  root.setProperty("--primary-foreground", foreground);
  root.setProperty("--ring", hex);
  root.setProperty("--chart-1", hex);
  root.setProperty("--sidebar-primary", hex);
  root.setProperty("--sidebar-primary-foreground", foreground);
  root.setProperty("--sidebar-ring", hex);
}

function clearCustomColor() {
  const root = document.documentElement.style;
  for (const property of CUSTOM_PROPERTIES) root.removeProperty(property);
}

/**
 * Applies the persisted admin color theme on every admin page (including login, which
 * doesn't render the picker itself) — mounted once in (admin)/[locale]/layout.tsx so it
 * always runs regardless of which admin page is active.
 */
export function AdminThemeSync() {
  const colorTheme = useAdminThemeStore((state) => state.colorTheme);
  const customColor = useAdminThemeStore((state) => state.customColor);

  useEffect(() => {
    useAdminThemeStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-admin-color-theme", colorTheme);
    if (colorTheme === "custom") {
      applyCustomColor(customColor);
    } else {
      clearCustomColor();
    }
  }, [colorTheme, customColor]);

  return null;
}
