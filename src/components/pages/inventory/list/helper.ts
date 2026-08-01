"use client";

import { useState } from "react";
import { useEntityList } from "@/hooks/useEntityList";
import { useDisclosure } from "@/hooks/useDisclosure";

export interface InventoryListItem {
  id: string;
  nameI18n: Record<string, string>;
  stock: number;
  option: {
    id: string;
    labelI18n: Record<string, string>;
    optionGroup: { product: { nameI18n: Record<string, string> } };
  } | null;
  product: { id: string; nameI18n: Record<string, string> } | null;
}

export function useInventoryListPage() {
  const list = useEntityList<InventoryListItem>({ endpoint: "/api/inventory" });
  const deleteDialog = useDisclosure();
  const [pendingDelete, setPendingDelete] = useState<InventoryListItem | null>(null);

  function requestDelete(item: InventoryListItem) {
    setPendingDelete(item);
    deleteDialog.open();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    await fetch(`/api/inventory/${pendingDelete.id}`, { method: "DELETE" });
    deleteDialog.close();
    setPendingDelete(null);
    list.reload();
  }

  return {
    table: { items: list.items, isLoading: list.isLoading, error: list.error },
    pagination: { page: list.page, setPage: list.setPage, total: list.total },
    actions: { requestDelete },
    dialog: { open: deleteDialog.isOpen, pendingDelete, onClose: deleteDialog.close, onConfirm: confirmDelete },
  };
}
