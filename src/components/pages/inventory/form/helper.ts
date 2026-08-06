"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useEntityForm } from "@/hooks/useEntityForm";
import { inventorySchema, inventoryDefaultValues } from "./config";

export function useInventoryFormPage(inventoryId?: string) {
  const router = useRouter();
  const tCommon = useTranslations("common");
  const [isLoadingInitial, setIsLoadingInitial] = useState(Boolean(inventoryId));

  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema: inventorySchema,
    defaultValues: inventoryDefaultValues,
    endpoint: inventoryId ? `/api/inventory/${inventoryId}` : "/api/inventory",
    method: inventoryId ? "PATCH" : "POST",
    onSuccess: () => {
      toast.success(tCommon("toast.saved"));
      router.push("/admin/inventory");
    },
  });

  useEffect(() => {
    if (!inventoryId) return;

    fetch(`/api/inventory/${inventoryId}`)
      .then((res) => res.json())
      .then((inventoryItem) => {
        form.reset({
          nameI18n: inventoryItem.nameI18n,
          stock: inventoryItem.stock,
          lowStockThreshold: inventoryItem.lowStockThreshold ?? undefined,
        });
      })
      .finally(() => setIsLoadingInitial(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventoryId]);

  return {
    form: { control: form.control, submit, isSubmitting, submitError, isLoadingInitial },
  };
}
