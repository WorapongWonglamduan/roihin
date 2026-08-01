import { prisma } from "@/lib/prisma";

export class StockConflictError extends Error {}

export interface StockShortage {
  optionId: string;
  available: number;
  requested: number;
}

// One option can be selected more than once (e.g. the same bead color on several positions) —
// accumulate per linked InventoryItem, scaled by how many of this configuration are being bought.
export function accumulateInventoryDemand(
  demand: Map<string, number>,
  options: { inventoryItemId: string | null }[],
  quantity: number,
) {
  for (const option of options) {
    if (!option.inventoryItemId) continue;
    demand.set(option.inventoryItemId, (demand.get(option.inventoryItemId) ?? 0) + quantity);
  }
}

// Plain read — used for the add-to-cart check, and to build a detailed error after a failed
// transactional decrement. Callers resolve optionId -> label themselves (they already have the
// labeled option data client-side).
export async function findStockShortages(demand: Map<string, number>): Promise<StockShortage[]> {
  if (demand.size === 0) return [];

  const items = await prisma.inventoryItem.findMany({
    where: { id: { in: [...demand.keys()] } },
    include: { option: true },
  });

  return items
    .map((item) => ({
      optionId: item.option?.id ?? item.id,
      available: item.stock,
      requested: demand.get(item.id) ?? 0,
    }))
    .filter((shortage) => shortage.available < shortage.requested);
}
