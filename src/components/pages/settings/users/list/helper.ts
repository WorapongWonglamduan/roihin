"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useEntityList } from "@/hooks/useEntityList";
import { useDisclosure } from "@/hooks/useDisclosure";

export interface StaffUserListItem {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  roles: { role: { id: string; name: string } }[];
}

export function useUsersListPage() {
  const tCommon = useTranslations("common");
  const list = useEntityList<StaffUserListItem>({ endpoint: "/api/staff-users" });
  const deleteDialog = useDisclosure();
  const [pendingDelete, setPendingDelete] = useState<StaffUserListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function requestDelete(item: StaffUserListItem) {
    setPendingDelete(item);
    setDeleteError(null);
    deleteDialog.open();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const res = await fetch(`/api/staff-users/${pendingDelete.id}`, { method: "DELETE" });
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
    actions: { requestDelete },
    dialog: {
      open: deleteDialog.isOpen,
      pendingDelete,
      deleteError,
      onClose: closeDeleteDialog,
      onConfirm: confirmDelete,
    },
  };
}
