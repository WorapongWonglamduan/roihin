"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useEntityList } from "@/hooks/useEntityList";
import { useDisclosure } from "@/hooks/useDisclosure";

export interface InventoryListItem {
  id: string;
  nameI18n: Record<string, string>;
  stock: number;
  lowStockThreshold: number | null;
  option: {
    id: string;
    labelI18n: Record<string, string>;
    optionGroup: { product: { nameI18n: Record<string, string> } };
  } | null;
  product: { id: string; nameI18n: Record<string, string> } | null;
}

export function useInventoryListPage() {
  const tCommon = useTranslations("common");
  const list = useEntityList<InventoryListItem>({ endpoint: "/api/inventory" });
  const deleteDialog = useDisclosure();
  const [pendingDelete, setPendingDelete] = useState<InventoryListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const formDialog = useDisclosure();
  const [editing, setEditing] = useState<InventoryListItem | null>(null);

  const adjustDialog = useDisclosure();
  const [adjusting, setAdjusting] = useState<InventoryListItem | null>(null);

  function openCreate() {
    setEditing(null);
    formDialog.open();
  }

  function openEdit(item: InventoryListItem) {
    setEditing(item);
    formDialog.open();
  }

  function openAdjust(item: InventoryListItem) {
    setAdjusting(item);
    adjustDialog.open();
  }

  function requestDelete(item: InventoryListItem) {
    setPendingDelete(item);
    setDeleteError(null);
    deleteDialog.open();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const res = await fetch(`/api/inventory/${pendingDelete.id}`, { method: "DELETE" });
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
    pagination: { page: list.page, setPage: list.setPage, total: list.total, limit: list.limit },
    actions: { requestDelete, openCreate, openEdit, openAdjust },
    dialog: {
      open: deleteDialog.isOpen,
      pendingDelete,
      deleteError,
      onClose: closeDeleteDialog,
      onConfirm: confirmDelete,
    },
    formDialog: { open: formDialog.isOpen, editing, onClose: formDialog.close, onSaved: list.reload },
    adjustDialog: { open: adjustDialog.isOpen, adjusting, onClose: adjustDialog.close, onAdjusted: list.reload },
  };
}
