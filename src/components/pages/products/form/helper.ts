"use client";

import { useCallback, useEffect, useState } from "react";
import { useDisclosure } from "@/hooks/useDisclosure";
import type { ProductEditingItem } from "@/components/pages/products/other/product-form-dialog";

// The manage page (media/options/basic-info) for an existing product only — creating now
// happens in a dialog on the list page (see products/list/), which lands here afterward.
export function useProductManagePage(productId: string) {
  const [product, setProduct] = useState<ProductEditingItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const editDialog = useDisclosure();

  const reload = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/products/${productId}`)
      .then((res) => res.json())
      .then((data) =>
        setProduct({
          id: data.id,
          nameI18n: data.nameI18n,
          slug: data.slug,
          descriptionI18n: data.descriptionI18n,
          basePrice: Number(data.basePrice),
          isActive: data.isActive,
          requiresModel: data.requiresModel,
          inventoryItem: data.inventoryItem ? { stock: data.inventoryItem.stock } : null,
        }),
      )
      .finally(() => setIsLoading(false));
  }, [productId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    product: { data: product, isLoading },
    editDialog: {
      open: editDialog.isOpen,
      onOpen: editDialog.open,
      onClose: editDialog.close,
      onSaved: () => {
        editDialog.close();
        reload();
      },
    },
  };
}
