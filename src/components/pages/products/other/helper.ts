"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useDisclosure } from "@/hooks/useDisclosure";
import { getLocalizedField } from "@/lib/i18n/content";
import type {
  OptionGroupKind,
  ProductMediaKind,
} from "@/generated/prisma/enums";

export interface OptionMediaItem {
  id: string;
  kind: ProductMediaKind;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface OptionItem {
  id: string;
  labelI18n: Record<string, string>;
  priceDelta: string;
  meshRef: string | null;
  beadCount: number | null;
  media: OptionMediaItem[];
  inventoryItemId: string | null;
  inventoryItem: { stock: number } | null;
}

export interface OptionGroupItem {
  id: string;
  kind: OptionGroupKind;
  nameI18n: Record<string, string>;
  sortOrder: number;
  options: OptionItem[];
}

type PendingDelete = { kind: "group" | "option"; id: string; label: string };

export function useProductOptionGroups(productId: string) {
  const locale = useLocale();
  const tCommon = useTranslations("common");
  const [groups, setGroups] = useState<OptionGroupItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const groupDialog = useDisclosure();
  const [editingGroup, setEditingGroup] = useState<OptionGroupItem | null>(
    null,
  );

  const optionDialog = useDisclosure();
  const [editingOption, setEditingOption] = useState<{
    groupId: string;
    groupKind: OptionGroupKind;
    option: OptionItem | null;
  } | null>(null);

  const deleteConfirmDialog = useDisclosure();
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const reload = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/option-groups?productId=${productId}`)
      .then((res) => res.json())
      .then((body) => setGroups(body.data))
      .finally(() => setIsLoading(false));
  }, [productId]);

  useEffect(() => {
    reload();
  }, [reload]);

  function openAddGroup() {
    setEditingGroup(null);
    groupDialog.open();
  }

  function openEditGroup(group: OptionGroupItem) {
    setEditingGroup(group);
    groupDialog.open();
  }

  function requestDeleteGroup(group: OptionGroupItem) {
    setDeleteError(null);
    setPendingDelete({
      kind: "group",
      id: group.id,
      label: getLocalizedField(group.nameI18n, locale),
    });
    deleteConfirmDialog.open();
  }

  function openAddOption(groupId: string, groupKind: OptionGroupKind) {
    setEditingOption({ groupId, groupKind, option: null });
    optionDialog.open();
  }

  function openEditOption(
    groupId: string,
    groupKind: OptionGroupKind,
    option: OptionItem,
  ) {
    setEditingOption({ groupId, groupKind, option });
    optionDialog.open();
  }

  function requestDeleteOption(option: OptionItem) {
    setDeleteError(null);
    setPendingDelete({
      kind: "option",
      id: option.id,
      label: getLocalizedField(option.labelI18n, locale),
    });
    deleteConfirmDialog.open();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const endpoint =
      pendingDelete.kind === "group"
        ? `/api/option-groups/${pendingDelete.id}`
        : `/api/options/${pendingDelete.id}`;
    const res = await fetch(endpoint, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setDeleteError(body.message ?? `Failed to delete (${res.status})`);
      return;
    }
    deleteConfirmDialog.close();
    setPendingDelete(null);
    reload();
    toast.success(tCommon("toast.deleted"));
  }

  function closeDeleteDialog() {
    deleteConfirmDialog.close();
    setPendingDelete(null);
    setDeleteError(null);
  }

  return {
    list: { groups, isLoading, reload },
    groupActions: {
      openAdd: openAddGroup,
      openEdit: openEditGroup,
      delete: requestDeleteGroup,
    },
    groupDialog: {
      open: groupDialog.isOpen,
      editing: editingGroup,
      onClose: groupDialog.close,
    },
    optionActions: {
      openAdd: openAddOption,
      openEdit: openEditOption,
      delete: requestDeleteOption,
    },
    optionDialog: {
      open: optionDialog.isOpen,
      editing: editingOption,
      onClose: optionDialog.close,
    },
    deleteConfirmDialog: {
      open: deleteConfirmDialog.isOpen,
      pendingDelete,
      deleteError,
      onClose: closeDeleteDialog,
      onConfirm: confirmDelete,
    },
  };
}
