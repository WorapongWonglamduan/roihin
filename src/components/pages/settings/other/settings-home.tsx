"use client";

import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Percent, ShieldCheck, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export function SettingsHome() {
  const t = useTranslations("admin.settings");
  const { data: session } = useSession();

  const cards = [
    {
      href: "/admin/settings/roles",
      icon: ShieldCheck,
      title: t("roles.title"),
      description: t("home.rolesDescription"),
      permission: PERMISSION.STAFF_MANAGE,
    },
    {
      href: "/admin/settings/users",
      icon: Users,
      title: t("users.title"),
      description: t("home.usersDescription"),
      permission: PERMISSION.STAFF_MANAGE,
    },
    {
      href: "/admin/settings/promotions",
      icon: Percent,
      title: t("promotions.title"),
      description: t("home.promotionsDescription"),
      permission: PERMISSION.PROMOTIONS_VIEW,
    },
  ].filter((card) => hasPermission(session, card.permission));

  return (
    <div className="flex flex-1 flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold text-foreground">{t("home.title")}</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.href} href={card.href}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <card.icon className="size-4.5 text-primary" />
                  </div>
                  <CardTitle>{card.title}</CardTitle>
                </div>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
