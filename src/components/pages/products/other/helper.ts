"use client";

import { useCallback, useEffect, useState } from "react";
import { useDisclosure } from "@/hooks/useDisclosure";
import type { OptionGroupKind } from "@/generated/prisma/enums";

export interface OptionItem {
  id: string;
  labelI18n: Record<string, string>;
  priceDelta: string;
  meshRef: string | null;
  beadCount: number | null;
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

export function useProductOptionGroups(productId: string) {
  const [groups, setGroups] = useState<OptionGroupItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const groupDialog = useDisclosure();
  const [editingGroup, setEditingGroup] = useState<OptionGroupItem | null>(null);

  const optionDialog = useDisclosure();
  const [editingOption, setEditingOption] = useState<{
    groupId: string;
    groupKind: OptionGroupKind;
    option: OptionItem | null;
  } | null>(null);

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

  async function deleteGroup(id: string) {
    await fetch(`/api/option-groups/${id}`, { method: "DELETE" });
    reload();
  }

  function openAddOption(groupId: string, groupKind: OptionGroupKind) {
    setEditingOption({ groupId, groupKind, option: null });
    optionDialog.open();
  }

  function openEditOption(groupId: string, groupKind: OptionGroupKind, option: OptionItem) {
    setEditingOption({ groupId, groupKind, option });
    optionDialog.open();
  }

  async function deleteOption(id: string) {
    await fetch(`/api/options/${id}`, { method: "DELETE" });
    reload();
  }

  return {
    list: { groups, isLoading, reload },
    groupActions: { openAdd: openAddGroup, openEdit: openEditGroup, delete: deleteGroup },
    groupDialog: { open: groupDialog.isOpen, editing: editingGroup, onClose: groupDialog.close },
    optionActions: { openAdd: openAddOption, openEdit: openEditOption, delete: deleteOption },
    optionDialog: { open: optionDialog.isOpen, editing: editingOption, onClose: optionDialog.close },
  };
}
