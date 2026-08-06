"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useEntityForm } from "@/hooks/useEntityForm";
import { promotionSchema, promotionDefaultValues } from "./config";

export function usePromotionFormPage(promotionId?: string) {
  const router = useRouter();
  const tCommon = useTranslations("common");
  const [isLoadingInitial, setIsLoadingInitial] = useState(Boolean(promotionId));

  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema: promotionSchema,
    defaultValues: promotionDefaultValues,
    endpoint: promotionId ? `/api/promotions/${promotionId}` : "/api/promotions",
    method: promotionId ? "PATCH" : "POST",
    onSuccess: () => {
      toast.success(tCommon("toast.saved"));
      router.push("/admin/settings/promotions");
    },
  });

  useEffect(() => {
    if (!promotionId) return;

    fetch(`/api/promotions/${promotionId}`)
      .then((res) => res.json())
      .then((promotion) => {
        form.reset({
          code: promotion.code,
          description: promotion.description ?? "",
          discountType: promotion.discountType,
          discountValue: Number(promotion.discountValue),
          isActive: promotion.isActive,
          startsAt: promotion.startsAt ? promotion.startsAt.slice(0, 10) : "",
          endsAt: promotion.endsAt ? promotion.endsAt.slice(0, 10) : "",
        });
      })
      .finally(() => setIsLoadingInitial(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promotionId]);

  return {
    form: { control: form.control, submit, isSubmitting, submitError, isLoadingInitial },
  };
}
