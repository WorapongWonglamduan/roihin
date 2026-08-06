"use client";

import { useTranslations, useLocale } from "next-intl";
import { ArrowLeft, Pencil } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OptionGroupsManager } from "@/components/pages/products/other/option-groups-manager";
import { ProductMediaManager } from "@/components/pages/products/other/product-media-manager";
import { useProductMedia } from "@/components/pages/products/other/media-helper";
import { ProductFormDialog } from "@/components/pages/products/other/product-form-dialog";
import { getLocalizedField } from "@/lib/i18n/content";
import { formatCurrency } from "@/lib/format-currency";
import { useProductManagePage } from "./helper";

export function ProductForm({ productId }: { productId: string }) {
  const t = useTranslations("admin.products");
  const locale = useLocale();
  const media = useProductMedia(productId);
  const { product, editDialog } = useProductManagePage(productId);

  if (product.isLoading || !product.data) {
    return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  }

  return (
    <div className="flex max-w-xl flex-col gap-6 p-8">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 w-fit"
        nativeButton={false}
        render={<Link href="/admin/products" />}
      >
        <ArrowLeft />
        {t("backToList")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{getLocalizedField(product.data.nameI18n, locale)}</CardTitle>
          <CardAction>
            <Button variant="outline" size="sm" onClick={editDialog.onOpen}>
              <Pencil />
              {t("editBasicInfo")}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{product.data.slug}</span>
            <Badge variant={product.data.isActive ? "default" : "secondary"}>
              {product.data.isActive ? t("active") : t("inactive")}
            </Badge>
          </div>
          <span>{formatCurrency(product.data.basePrice)}</span>
        </CardContent>
      </Card>

      <OptionGroupsManager productId={productId} />
      <ProductMediaManager media={media} />

      <ProductFormDialog
        open={editDialog.open}
        onOpenChange={(open) => {
          if (!open) editDialog.onClose();
        }}
        editing={product.data}
        onCreated={() => {}}
        onSaved={editDialog.onSaved}
      />
    </div>
  );
}
