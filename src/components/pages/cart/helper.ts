"use client";

import { useEffect, useState } from "react";
import { useCartStore } from "@/stores/useCartStore";

export function useCartPage() {
  const [hasHydrated, setHasHydrated] = useState(false);
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const setQuantity = useCartStore((state) => state.setQuantity);

  useEffect(() => {
    useCartStore.persist.rehydrate();
    setHasHydrated(true);
  }, []);

  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return {
    query: { hasHydrated },
    list: { items },
    actions: { removeItem, setQuantity },
    pricing: { total },
  };
}
