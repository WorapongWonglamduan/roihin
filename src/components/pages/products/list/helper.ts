"use client";

import { useState } from "react";
import { useEntityList } from "@/hooks/useEntityList";
import { useDisclosure } from "@/hooks/useDisclosure";

export interface ProductListItem {
  id: string;
  slug: string;
  nameI18n: Record<string, string>;
  basePrice: string;
  isActive: boolean;
}

export function useProductsListPage() {
  const list = useEntityList<ProductListItem>({ endpoint: "/api/products" });
  const deleteDialog = useDisclosure();
  const [pendingDelete, setPendingDelete] = useState<ProductListItem | null>(null);

  function requestDelete(product: ProductListItem) {
    setPendingDelete(product);
    deleteDialog.open();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    await fetch(`/api/products/${pendingDelete.id}`, { method: "DELETE" });
    deleteDialog.close();
    setPendingDelete(null);
    list.reload();
  }

  return {
    table: { items: list.items, isLoading: list.isLoading, error: list.error },
    filters: { search: list.search, setSearch: list.setSearch },
    pagination: { page: list.page, setPage: list.setPage, total: list.total },
    actions: { requestDelete },
    dialog: { open: deleteDialog.isOpen, pendingDelete, onClose: deleteDialog.close, onConfirm: confirmDelete },
  };
}
