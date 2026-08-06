import { OptionGroupKind } from "@/generated/prisma/enums";
import type { ProductCustomization } from "@/lib/customization/types";

interface OptionLike {
  id: string;
  inventoryItemId: string | null;
}

interface OptionGroupLike {
  id: string;
  kind: OptionGroupKind;
  options: OptionLike[];
}

interface ProductLike {
  inventoryItemId: string | null;
  optionGroups: OptionGroupLike[];
}

// Re-resolves which inventory items (and how many times) one order item's already-valid,
// already-stored customization touches — used to restock a cancelled order (src/lib/inventory/
// restock.ts). Deliberately NOT reused by POST /api/orders' creation path, which resolves the
// same selections inline alongside 400-error validation that doesn't apply here — the
// customization is known-good at restock time, it was validated once already at order creation.
// Any selection that no longer resolves (e.g. an option was deleted after the order was placed)
// is silently skipped rather than erroring — restocking should never fail because catalog data
// moved on.
export function resolveOrderItemDemand(
  product: ProductLike,
  customization: ProductCustomization,
): { inventoryItemId: string | null }[] {
  const selected: OptionLike[] = [];

  const sizeGroup = product.optionGroups.find((group) => group.kind === OptionGroupKind.SIZE);
  const sizeOption = sizeGroup?.options.find((option) => option.id === customization.sizeOptionId);
  if (sizeOption) selected.push(sizeOption);

  const wholePieceGroupsById = new Map(
    product.optionGroups.filter((group) => group.kind === OptionGroupKind.WHOLE_PIECE).map((group) => [group.id, group]),
  );
  for (const [groupId, optionId] of Object.entries(customization.wholePiece ?? {})) {
    const option = wholePieceGroupsById.get(groupId)?.options.find((candidate) => candidate.id === optionId);
    if (option) selected.push(option);
  }

  const beadPoolById = new Map(
    product.optionGroups
      .filter((group) => group.kind === OptionGroupKind.BEAD_CATALOG)
      .flatMap((group) => group.options)
      .map((option) => [option.id, option]),
  );
  for (const beadOptionId of customization.beads ?? []) {
    const option = beadPoolById.get(beadOptionId);
    if (option) selected.push(option);
  }

  return [...selected, { inventoryItemId: product.inventoryItemId }];
}
