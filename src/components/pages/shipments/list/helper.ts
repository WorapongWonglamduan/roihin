"use client";

import { useEntityList } from "@/hooks/useEntityList";

export interface ShipmentListItem {
  id: string;
  status: string;
  createdAt: string;
  customer: { id: string; name: string | null; email: string | null };
  shipment: { courier: string | null; trackingNumber: string | null; status: string } | null;
}

export function useShipmentsListPage() {
  const list = useEntityList<ShipmentListItem>({ endpoint: "/api/shipments" });

  return {
    table: { items: list.items, isLoading: list.isLoading, error: list.error },
    pagination: { page: list.page, setPage: list.setPage, total: list.total, limit: list.limit },
  };
}
