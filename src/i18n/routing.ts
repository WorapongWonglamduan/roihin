import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // This is a Thai-market storefront — first-time visitors should always land on `th`
  // regardless of the browser's Accept-Language, not next-intl's default browser-locale
  // negotiation. Users can still switch languages explicitly (stored via the locale cookie).
  localeDetection: false,
});
