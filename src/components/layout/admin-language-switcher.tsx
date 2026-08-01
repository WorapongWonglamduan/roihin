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

export function AdminLanguageSwitcher() {
  const t = useTranslations("admin.nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            aria-label={t("language")}
            className="w-full justify-start gap-2 px-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2!"
          />
        }
      >
        <Globe className="size-4 shrink-0" />
        <span className="group-data-[collapsible=icon]:hidden">
          {LOCALE_LABEL[locale] ?? locale.toUpperCase()}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="right">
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
