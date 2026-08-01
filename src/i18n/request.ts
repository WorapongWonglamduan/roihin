import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, locales } from "./locales";
import { routing } from "./routing";

const NAMESPACES = ["common", "shop", "admin", "configurator"] as const;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(locales, requested) ? requested : defaultLocale;

  const messages = Object.fromEntries(
    await Promise.all(
      NAMESPACES.map(async (namespace) => [
        namespace,
        (await import(`../../messages/${locale}/${namespace}.json`)).default,
      ]),
    ),
  );

  return {
    locale,
    messages,
  };
});

export { routing };
