"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCartPage } from "./helper";

export function CartPage() {
  const t = useTranslations("shop.cart");
  const { query, list, actions, pricing } = useCartPage();

  if (!query.hasHydrated) {
    return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  }

  if (list.items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <p className="text-muted-foreground">{t("empty")}</p>
        <Button nativeButton={false} render={<Link href="/" />}>
          {t("continueShopping")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>

      <div className="flex flex-col gap-4">
        {list.items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 rounded-lg border p-4">
            {item.snapshotUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.snapshotUrl} alt={item.productName} className="h-20 w-20 rounded object-cover" />
            )}
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-medium">{item.productName}</span>
              {(item.selections.size || item.selections.wholePiece.length > 0) && (
                <span className="text-sm text-muted-foreground">
                  {[item.selections.size?.label, ...item.selections.wholePiece.map((w) => w.label)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {item.selections.beads.length > 0 && (
                <div className="flex gap-1 overflow-x-auto py-0.5">
                  {item.selections.beads.map((bead, index) => (
                    <span
                      key={index}
                      title={bead.label}
                      className="size-3 shrink-0 rounded-full ring-1 ring-foreground/10"
                      style={{ backgroundColor: bead.color }}
                    />
                  ))}
                </div>
              )}
              <span className="text-sm">{item.unitPrice.toLocaleString()}</span>
            </div>
            <Input
              type="number"
              min={1}
              value={item.quantity}
              onChange={(e) => actions.setQuantity(item.id, Number(e.target.value))}
              className="w-16"
            />
            <Button variant="destructive" size="sm" onClick={() => actions.removeItem(item.id)}>
              {t("remove")}
            </Button>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t pt-4">
        <p className="text-lg font-semibold">
          {t("total")}: {pricing.total.toLocaleString()}
        </p>
        <Button nativeButton={false} render={<Link href="/checkout" />}>
          {t("checkout")}
        </Button>
      </div>
    </div>
  );
}
