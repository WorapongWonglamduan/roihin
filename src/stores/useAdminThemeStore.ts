import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_ADMIN_COLOR_THEME, type AdminColorTheme } from "@/constants/admin-color-themes";

const DEFAULT_CUSTOM_COLOR = "#6366f1";

interface AdminThemeState {
  colorTheme: AdminColorTheme | "custom";
  customColor: string;
  setColorTheme: (theme: AdminColorTheme) => void;
  setCustomColor: (hex: string) => void;
}

export const useAdminThemeStore = create<AdminThemeState>()(
  persist(
    (set) => ({
      colorTheme: DEFAULT_ADMIN_COLOR_THEME,
      customColor: DEFAULT_CUSTOM_COLOR,
      setColorTheme: (theme) => set({ colorTheme: theme }),
      setCustomColor: (hex) => set({ colorTheme: "custom", customColor: hex }),
    }),
    // Same rationale as useCartStore: skip automatic hydration so server-rendered shell and
    // the client's first paint both start from the same default, then rehydrate explicitly
    // on mount (see AdminThemeSync) — avoids a hydration mismatch warning.
    { name: "roihin-admin-theme", skipHydration: true },
  ),
);
