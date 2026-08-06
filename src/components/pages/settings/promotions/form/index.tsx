"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { DiscountType } from "@/generated/prisma/enums";
import { getPromotionFields } from "./config";
import { usePromotionFormPage } from "./helper";

export function PromotionForm({ promotionId }: { promotionId?: string }) {
  const t = useTranslations("admin.settings.promotions");
  const { form } = usePromotionFormPage(promotionId);

  const discountTypeOptions = [
    { value: DiscountType.percentage, label: t("discountType.percentage") },
    { value: DiscountType.fixed_amount, label: t("discountType.fixed_amount") },
  ];

  if (form.isLoadingInitial) {
    return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  }

  return (
    <div className="flex max-w-xl flex-col gap-6 p-8">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" nativeButton={false} render={<Link href="/admin/settings/promotions" />}>
        <ArrowLeft />
        {t("backToList")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{promotionId ? t("editTitle") : t("addTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.submit} className="flex flex-col gap-6">
            <DynamicFormFields fields={getPromotionFields(discountTypeOptions)} control={form.control} />
            {form.submitError && <p className="text-sm text-destructive">{form.submitError}</p>}
            <Button type="submit" disabled={form.isSubmitting} className="w-fit">
              {form.isSubmitting ? t("saving") : t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
