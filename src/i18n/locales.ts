export const locales = (process.env.NEXT_PUBLIC_LOCALES ?? "th,en")
  .split(",")
  .map((locale) => locale.trim())
  .filter(Boolean);

export const defaultLocale = process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? locales[0] ?? "th";

export type AppLocale = (typeof locales)[number];
