"use client";

import { useEntityList } from "@/hooks/useEntityList";

export interface OrderListItem {
  id: string;
  status: string;
  totalPrice: string;
  createdAt: string;
  customer: { name: string | null; email: string | null };
  items: { id: string }[];
}

export function useOrdersListPage() {
  const list = useEntityList<OrderListItem>({ endpoint: "/api/orders" });

  return {
    table: { items: list.items, isLoading: list.isLoading, error: list.error },
    filters: { search: list.search, setSearch: list.setSearch },
    pagination: { page: list.page, setPage: list.setPage, total: list.total, limit: list.limit },
  };
}
