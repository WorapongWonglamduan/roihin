"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

export interface InventoryItemInfo {
  id: string;
  nameI18n: Record<string, string>;
  stock: number;
}

export interface StockMovementItem {
  id: string;
  type: "order" | "restock" | "manual_adjustment";
  delta: number;
  quantityBefore: number;
  quantityAfter: number;
  note: string | null;
  createdBy: { name: string } | null;
  createdAt: string;
}

export function useStockAdjustPage(inventoryItemId: string) {
  const tCommon = useTranslations("common");

  const [item, setItem] = useState<InventoryItemInfo | null>(null);
  const [isLoadingItem, setIsLoadingItem] = useState(true);

  const [movements, setMovements] = useState<StockMovementItem[]>([]);
  const [isLoadingMovements, setIsLoadingMovements] = useState(true);

  const [direction, setDirection] = useState<"in" | "out">("in");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function loadItem() {
    setIsLoadingItem(true);
    fetch(`/api/inventory/${inventoryItemId}`)
      .then((res) => res.json())
      .then(setItem)
      .finally(() => setIsLoadingItem(false));
  }

  function loadMovements() {
    setIsLoadingMovements(true);
    fetch(`/api/inventory/${inventoryItemId}/movements?limit=20`)
      .then((res) => res.json())
      .then((body) => setMovements(body.data ?? []))
      .finally(() => setIsLoadingMovements(false));
  }

  useEffect(() => {
    loadItem();
    loadMovements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventoryItemId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/inventory/${inventoryItemId}/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direction, quantity: Number(quantity), reason }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${res.status})`);
      }
      toast.success(tCommon("toast.saved"));
      setQuantity("");
      setReason("");
      loadItem();
      loadMovements();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    item: { data: item, isLoading: isLoadingItem },
    movements: { data: movements, isLoading: isLoadingMovements },
    form: { direction, setDirection, quantity, setQuantity, reason, setReason, submit, isSubmitting, submitError },
  };
}
