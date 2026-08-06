"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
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
  const tCommon = useTranslations("common");
  const router = useRouter();
  const list = useEntityList<ProductListItem>({ endpoint: "/api/products" });
  const deleteDialog = useDisclosure();
  const [pendingDelete, setPendingDelete] = useState<ProductListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const createDialog = useDisclosure();

  // Creating still lands on the product's manage page next — that's the only place
  // OptionGroupsManager/ProductMediaManager render (they need a real productId to attach to), so
  // the very next thing an admin needs after adding a product is right there.
  function handleCreated(productId: string) {
    createDialog.close();
    router.push(`/admin/products/edit/${productId}`);
  }

  function requestDelete(product: ProductListItem) {
    setPendingDelete(product);
    setDeleteError(null);
    deleteDialog.open();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const res = await fetch(`/api/products/${pendingDelete.id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setDeleteError(body.message ?? `Failed to delete (${res.status})`);
      return;
    }
    deleteDialog.close();
    setPendingDelete(null);
    list.reload();
    toast.success(tCommon("toast.deleted"));
  }

  function closeDeleteDialog() {
    deleteDialog.close();
    setPendingDelete(null);
    setDeleteError(null);
  }

  return {
    table: { items: list.items, isLoading: list.isLoading, error: list.error },
    filters: { search: list.search, setSearch: list.setSearch },
    pagination: { page: list.page, setPage: list.setPage, total: list.total, limit: list.limit },
    actions: { requestDelete, openCreate: createDialog.open },
    dialog: {
      open: deleteDialog.isOpen,
      pendingDelete,
      deleteError,
      onClose: closeDeleteDialog,
      onConfirm: confirmDelete,
    },
    createDialog: { open: createDialog.isOpen, onClose: createDialog.close, onCreated: handleCreated },
  };
}
