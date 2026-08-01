"use client";

import { Check, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales } from "@/i18n/locales";
import { LOCALE_LABEL } from "@/constants/locale-labels";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ShopLanguageSwitcher() {
  const t = useTranslations("common.nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={t("language")} />}>
        <Globe />
        {LOCALE_LABEL[locale] ?? locale.toUpperCase()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {locales.map((value) => (
          <DropdownMenuItem key={value} onClick={() => router.replace(pathname, { locale: value })}>
            <span className="flex size-3.5 items-center justify-center">
              {value === locale && <Check className="size-3.5" />}
            </span>
            {LOCALE_LABEL[value] ?? value.toUpperCase()}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
