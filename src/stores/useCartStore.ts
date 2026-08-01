import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItemSelections {
  size: { optionId: string; label: string; beadCount: number } | null;
  wholePiece: { groupId: string; groupLabel: string; optionId: string; label: string }[];
  /** One entry per bead position, in order — pre-resolved labels/colors, same principle as
   * today's optionLabels: baked in at add-to-cart time, not re-fetched from the catalog later. */
  beads: { optionId: string; label: string; color: string }[];
}

export interface CartItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  selections: CartItemSelections;
  unitPrice: number;
  quantity: number;
  snapshotUrl?: string;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => ({
          items: [...state.items, { ...item, id: crypto.randomUUID() }],
        })),
      removeItem: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      setQuantity: (id, quantity) => {
        const normalized = Math.max(1, Math.floor(quantity) || 1);
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, quantity: normalized } : item)),
        }));
      },
      clear: () => set({ items: [] }),
    }),
    // Cart is client/localStorage-only — skip the middleware's automatic hydration so the
    // server-rendered shell and the client's first paint both start from `items: []` and match;
    // components that render `items` rehydrate explicitly on mount (see hooks/useHasHydrated).
    { name: "roihin-cart", skipHydration: true },
  ),
);
