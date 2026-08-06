"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useEntityList } from "@/hooks/useEntityList";
import { useDisclosure } from "@/hooks/useDisclosure";

export interface RoleListItem {
  id: string;
  name: string;
  permissions: string[];
}

export function useRolesListPage() {
  const tCommon = useTranslations("common");
  const list = useEntityList<RoleListItem>({ endpoint: "/api/roles" });
  const deleteDialog = useDisclosure();
  const [pendingDelete, setPendingDelete] = useState<RoleListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const formDialog = useDisclosure();
  const [editing, setEditing] = useState<RoleListItem | null>(null);

  function openCreate() {
    setEditing(null);
    formDialog.open();
  }

  function openEdit(item: RoleListItem) {
    setEditing(item);
    formDialog.open();
  }

  function requestDelete(item: RoleListItem) {
    setPendingDelete(item);
    setDeleteError(null);
    deleteDialog.open();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const res = await fetch(`/api/roles/${pendingDelete.id}`, { method: "DELETE" });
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
    actions: { requestDelete, openCreate, openEdit },
    dialog: {
      open: deleteDialog.isOpen,
      pendingDelete,
      deleteError,
      onClose: closeDeleteDialog,
      onConfirm: confirmDelete,
    },
    formDialog: { open: formDialog.isOpen, editing, onClose: formDialog.close, onSaved: list.reload },
  };
}
