"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useEntityForm } from "@/hooks/useEntityForm";
import { productSchema, productDefaultValues } from "./config";

export function useProductFormPage(productId?: string) {
  const router = useRouter();
  const [isLoadingInitial, setIsLoadingInitial] = useState(Boolean(productId));

  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema: productSchema,
    defaultValues: productDefaultValues,
    endpoint: productId ? `/api/products/${productId}` : "/api/products",
    method: productId ? "PATCH" : "POST",
    onSuccess: () => router.push("/admin/products"),
  });

  useEffect(() => {
    if (!productId) return;

    fetch(`/api/products/${productId}`)
      .then((res) => res.json())
      .then((product) => {
        form.reset({
          nameI18n: product.nameI18n,
          slug: product.slug,
          descriptionI18n: product.descriptionI18n,
          basePrice: Number(product.basePrice),
          modelUrl: product.modelUrl,
          coverImageUrl: product.coverImageUrl ?? "",
          isActive: product.isActive,
          stockQuantity: product.inventoryItem?.stock ?? undefined,
        });
      })
      .finally(() => setIsLoadingInitial(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  return {
    form: { control: form.control, submit, isSubmitting, submitError, isLoadingInitial },
  };
}
