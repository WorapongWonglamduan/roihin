"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useEntityForm } from "@/hooks/useEntityForm";
import type { ProductMediaItem } from "@/components/pages/products/other/media-helper";
import { productSchema, productDefaultValues } from "./config";

export function useProductFormPage(productId?: string, localMedia?: ProductMediaItem[]) {
  const router = useRouter();
  const tCommon = useTranslations("common");
  const [isLoadingInitial, setIsLoadingInitial] = useState(Boolean(productId));
  // Once a product has an option with its own stock, product-level stock stops applying (see
  // POST /api/options + PATCH /api/products/[id]) — inventoryItem comes back null in that case.
  const [tracksStockViaOptions, setTracksStockViaOptions] = useState(false);

  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema: productSchema,
    defaultValues: productDefaultValues,
    endpoint: productId ? `/api/products/${productId}` : "/api/products",
    method: productId ? "PATCH" : "POST",
    // Only relevant on create — the images/models picked before the product row existed (see
    // useLocalProductMedia) ride along in the same POST body so the server can create them in one
    // transaction with the product itself.
    transformBody: (values) =>
      productId
        ? values
        : { ...values, media: localMedia?.map(({ kind, url, isPrimary }) => ({ kind, url, isPrimary })) },
    // Creating: land on this product's own edit page next, not the list — that's the only place
    // OptionGroupsManager renders (it needs a real productId to attach to), so the very next thing
    // an admin needs after adding a product is right there instead of one more click away.
    // Editing an existing product still returns to the list as before.
    onSuccess: (data) => {
      toast.success(tCommon("toast.saved"));
      router.push(productId ? "/admin/products" : `/admin/products/edit/${(data as { id: string }).id}`);
    },
  });

  useEffect(() => {
    if (!productId) return;

    fetch(`/api/products/${productId}`)
      .then((res) => res.json())
      .then((product) => {
        setTracksStockViaOptions(product.inventoryItem == null);
        form.reset({
          nameI18n: product.nameI18n,
          slug: product.slug,
          descriptionI18n: product.descriptionI18n,
          basePrice: Number(product.basePrice),
          isActive: product.isActive,
          requiresModel: product.requiresModel,
          stockQuantity: product.inventoryItem?.stock ?? 0,
        });
      })
      .finally(() => setIsLoadingInitial(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  return {
    form: { control: form.control, submit, isSubmitting, submitError, isLoadingInitial, tracksStockViaOptions },
  };
}
