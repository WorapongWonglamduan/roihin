"use client";

import { useState } from "react";
import { useEntityList } from "@/hooks/useEntityList";
import { useDisclosure } from "@/hooks/useDisclosure";

export interface ShipmentListItem {
  id: string;
  status: string;
  createdAt: string;
  customer: { id: string; name: string | null; email: string | null };
  shipment: { courier: string | null; trackingNumber: string | null; status: string } | null;
}

export function useShipmentsListPage() {
  const list = useEntityList<ShipmentListItem>({ endpoint: "/api/shipments" });

  const formDialog = useDisclosure();
  const [editing, setEditing] = useState<ShipmentListItem | null>(null);

  function openEdit(item: ShipmentListItem) {
    setEditing(item);
    formDialog.open();
  }

  return {
    table: { items: list.items, isLoading: list.isLoading, error: list.error },
    pagination: { page: list.page, setPage: list.setPage, total: list.total, limit: list.limit },
    actions: { openEdit },
    formDialog: { open: formDialog.isOpen, editing, onClose: formDialog.close, onSaved: list.reload },
  };
}
