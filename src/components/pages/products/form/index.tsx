"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { OptionGroupsManager } from "@/components/pages/products/other/option-groups-manager";
import { ProductMediaManager } from "@/components/pages/products/other/product-media-manager";
import { productFields } from "./config";
import { useProductFormPage } from "./helper";

export function ProductForm({ productId }: { productId?: string }) {
  const t = useTranslations("admin.products");
  const { form } = useProductFormPage(productId);

  if (form.isLoadingInitial) {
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
          <CardTitle>{productId ? t("editTitle") : t("addTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.submit} className="flex flex-col gap-6">
            <DynamicFormFields fields={productFields} control={form.control} />
            {form.submitError && <p className="text-sm text-destructive">{form.submitError}</p>}
            <Button type="submit" disabled={form.isSubmitting} className="w-fit">
              {form.isSubmitting ? t("saving") : t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {productId && <OptionGroupsManager productId={productId} />}
      {productId && <ProductMediaManager productId={productId} />}
    </div>
  );
}
