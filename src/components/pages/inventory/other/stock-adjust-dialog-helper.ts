"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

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

// inventoryItemId is null while the dialog is closed (or has no item yet) — skips fetching/
// resets local state so reopening for a different item never shows stale data from the last one.
export function useStockAdjustDialog(inventoryItemId: string | null, onAdjusted: () => void) {
  const tCommon = useTranslations("common");

  const [movements, setMovements] = useState<StockMovementItem[]>([]);
  const [isLoadingMovements, setIsLoadingMovements] = useState(false);

  const [direction, setDirection] = useState<"in" | "out">("in");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function loadMovements() {
    if (!inventoryItemId) return;
    setIsLoadingMovements(true);
    fetch(`/api/inventory/${inventoryItemId}/movements?limit=20`)
      .then((res) => res.json())
      .then((body) => setMovements(body.data ?? []))
      .finally(() => setIsLoadingMovements(false));
  }

  useEffect(() => {
    setDirection("in");
    setQuantity("");
    setReason("");
    setSubmitError(null);
    setMovements([]);
    if (inventoryItemId) loadMovements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventoryItemId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!inventoryItemId) return;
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
      loadMovements();
      onAdjusted();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    movements: { data: movements, isLoading: isLoadingMovements },
    form: { direction, setDirection, quantity, setQuantity, reason, setReason, submit, isSubmitting, submitError },
  };
}
