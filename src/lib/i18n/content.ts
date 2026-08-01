import { defaultLocale } from "@/i18n/locales";

/**
 * Reads an admin-translated `*_i18n` JSONB field, falling back requested locale → default
 * locale → first available value. Never index an `*_i18n` field directly — a missing
 * translation should fall back to the site's configured default, not whichever key happens
 * to be first in the object.
 */
export function getLocalizedField(
  field: Record<string, string> | null | undefined,
  locale: string,
  fallback = "",
): string {
  if (!field) return fallback;

  const requested = field[locale];
  if (requested) return requested;

  const defaulted = field[defaultLocale];
  if (defaulted) return defaulted;

  return Object.values(field).find((value) => Boolean(value)) ?? fallback;
}
