import type { Prisma } from "@/generated/prisma/client";
import type { OptionGroupKind } from "@/generated/prisma/enums";
import type { ProductCustomization } from "@/lib/customization/types";
import { accumulateInventoryDemand } from "./stock";
import { resolveOrderItemDemand } from "./resolve-demand";

interface OrderForRestock {
  id: string;
  items: {
    quantity: number;
    customization: Prisma.JsonValue;
    product: {
      inventoryItemId: string | null;
      optionGroups: { id: string; kind: OptionGroupKind; options: { id: string; inventoryItemId: string | null }[] }[];
    };
  }[];
}

// Called when an order transitions to `cancelled` (src/app/api/orders/[id]/route.ts PATCH) —
// gives back everything POST /api/orders took at checkout, and writes a matching `restock`
// StockMovement per inventory item so the ledger stays complete. Caller is responsible for
// wrapping this in the same transaction as the status update (and for the not-already-cancelled
// guard) — this function only touches stock/movements, never Order itself.
export async function restockOrderItems(tx: Prisma.TransactionClient, order: OrderForRestock): Promise<void> {
  const demand = new Map<string, number>();

  for (const item of order.items) {
    const customization = item.customization as unknown as ProductCustomization;
    const selections = resolveOrderItemDemand(item.product, customization);
    accumulateInventoryDemand(demand, selections, item.quantity);
  }

  for (const [inventoryItemId, quantity] of demand) {
    const updated = await tx.inventoryItem.update({
      where: { id: inventoryItemId },
      data: { stock: { increment: quantity } },
    });
    await tx.stockMovement.create({
      data: {
        inventoryItemId,
        type: "restock",
        delta: quantity,
        quantityBefore: updated.stock - quantity,
        quantityAfter: updated.stock,
        orderId: order.id,
      },
    });
  }
}
