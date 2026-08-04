"use client";

import { LogOut } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { AdminThemePicker } from "./admin-theme-picker";
import { AdminLanguageSwitcher } from "./admin-language-switcher";

export function AdminHeader() {
  const t = useTranslations("admin.nav");
  const { data: session } = useSession();
  const router = useRouter();

  async function handleLogout() {
    await signOut({ redirect: false });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-end gap-1 border-b border-border bg-background px-4">
      {session?.user?.email && (
        <span className="mr-2 truncate text-xs text-muted-foreground">{session.user.email}</span>
      )}
      <AdminLanguageSwitcher />
      <AdminThemePicker />
      <Button variant="ghost" size="icon" aria-label={t("logout")} onClick={handleLogout}>
        <LogOut className="size-4" />
      </Button>
    </header>
  );
}
