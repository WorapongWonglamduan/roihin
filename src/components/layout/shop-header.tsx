"use client";

import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Gem, ShoppingBag } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/useCartStore";
import { ShopLanguageSwitcher } from "./shop-language-switcher";

export function ShopHeader() {
  const t = useTranslations("common");
  const router = useRouter();
  const { data: session } = useSession();
  const items = useCartStore((state) => state.items);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    useCartStore.persist.rehydrate();
    setHasHydrated(true);
  }, []);

  const itemCount = hasHydrated ? items.reduce((sum, item) => sum + item.quantity, 0) : 0;
  const isCustomer = session?.user?.principal === "customer";

  async function handleLogout() {
    await signOut({ redirect: false });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-full bg-primary/10">
            <Gem className="size-4 text-primary" />
          </span>
          {t("appName")}
        </Link>

        <nav className="flex items-center gap-1">
          <ShopLanguageSwitcher />
          {isCustomer ? (
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              {t("nav.logout")}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/login" />}>
              {t("nav.login")}
            </Button>
          )}
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/cart" className="relative" />}>
            <ShoppingBag />
            {t("nav.cart")}
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex size-4.5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
                {itemCount}
              </span>
            )}
          </Button>
        </nav>
      </div>
    </header>
  );
}
