export const ADMIN_COLOR_THEME = {
  NEUTRAL: "neutral",
  SLATE: "slate",
  GRAY: "gray",
  ZINC: "zinc",
  STONE: "stone",
  RED: "red",
  ORANGE: "orange",
  AMBER: "amber",
  YELLOW: "yellow",
  LIME: "lime",
  GREEN: "green",
  EMERALD: "emerald",
  TEAL: "teal",
  CYAN: "cyan",
  SKY: "sky",
  BLUE: "blue",
  INDIGO: "indigo",
  VIOLET: "violet",
  PURPLE: "purple",
  FUCHSIA: "fuchsia",
  PINK: "pink",
  ROSE: "rose",
} as const;

export type AdminColorTheme = (typeof ADMIN_COLOR_THEME)[keyof typeof ADMIN_COLOR_THEME];

export const DEFAULT_ADMIN_COLOR_THEME: AdminColorTheme = ADMIN_COLOR_THEME.BLUE;

// Swatch preview colors — mirrors shadcn/ui's own "Base Color" picker (Tailwind's default
// oklch palette). Matches the light-mode `--primary` value applied by each corresponding
// `.theme-admin[data-color-theme="..."]` block in globals.css.
export const ADMIN_COLOR_THEME_OPTIONS: Array<{
  value: AdminColorTheme;
  label: string;
  swatch: string;
}> = [
  { value: ADMIN_COLOR_THEME.NEUTRAL, label: "Neutral", swatch: "oklch(0.205 0 0)" },
  { value: ADMIN_COLOR_THEME.SLATE, label: "Slate", swatch: "oklch(0.208 0.042 265.755)" },
  { value: ADMIN_COLOR_THEME.GRAY, label: "Gray", swatch: "oklch(0.21 0.034 264.665)" },
  { value: ADMIN_COLOR_THEME.ZINC, label: "Zinc", swatch: "oklch(0.21 0.006 285.885)" },
  { value: ADMIN_COLOR_THEME.STONE, label: "Stone", swatch: "oklch(0.216 0.006 56.043)" },
  { value: ADMIN_COLOR_THEME.RED, label: "Red", swatch: "oklch(0.577 0.245 27.325)" },
  { value: ADMIN_COLOR_THEME.ORANGE, label: "Orange", swatch: "oklch(0.646 0.222 41.116)" },
  { value: ADMIN_COLOR_THEME.AMBER, label: "Amber", swatch: "oklch(0.666 0.179 58.318)" },
  { value: ADMIN_COLOR_THEME.YELLOW, label: "Yellow", swatch: "oklch(0.681 0.162 75.834)" },
  { value: ADMIN_COLOR_THEME.LIME, label: "Lime", swatch: "oklch(0.648 0.2 131.684)" },
  { value: ADMIN_COLOR_THEME.GREEN, label: "Green", swatch: "oklch(0.627 0.194 149.214)" },
  { value: ADMIN_COLOR_THEME.EMERALD, label: "Emerald", swatch: "oklch(0.596 0.145 163.225)" },
  { value: ADMIN_COLOR_THEME.TEAL, label: "Teal", swatch: "oklch(0.6 0.118 184.704)" },
  { value: ADMIN_COLOR_THEME.CYAN, label: "Cyan", swatch: "oklch(0.609 0.126 221.723)" },
  { value: ADMIN_COLOR_THEME.SKY, label: "Sky", swatch: "oklch(0.588 0.158 241.966)" },
  { value: ADMIN_COLOR_THEME.BLUE, label: "Blue", swatch: "oklch(0.546 0.245 262.881)" },
  { value: ADMIN_COLOR_THEME.INDIGO, label: "Indigo", swatch: "oklch(0.511 0.262 276.966)" },
  { value: ADMIN_COLOR_THEME.VIOLET, label: "Violet", swatch: "oklch(0.541 0.281 293.009)" },
  { value: ADMIN_COLOR_THEME.PURPLE, label: "Purple", swatch: "oklch(0.558 0.288 302.321)" },
  { value: ADMIN_COLOR_THEME.FUCHSIA, label: "Fuchsia", swatch: "oklch(0.591 0.293 322.896)" },
  { value: ADMIN_COLOR_THEME.PINK, label: "Pink", swatch: "oklch(0.65 0.2 358)" },
  { value: ADMIN_COLOR_THEME.ROSE, label: "Rose", swatch: "oklch(0.586 0.253 17.585)" },
];
