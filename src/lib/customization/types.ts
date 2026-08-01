/**
 * Shape of `OrderItem.customization` / `SavedDesign.customization` (see prisma/schema.prisma) and
 * of the payload sent from cart/checkout when creating an order. Stored as option ids only, not
 * label snapshots — same convention as `OrderItem.productId` being a live FK rather than a
 * snapshot.
 */
export interface ProductCustomization {
  /** Option.id of the chosen SIZE-kind option. Null if the product has no SIZE group. */
  sizeOptionId: string | null;
  /** { [optionGroupId]: optionId } for WHOLE_PIECE-kind groups only. */
  wholePiece: Record<string, string>;
  /**
   * One BEAD_CATALOG option id per position, length === the chosen size's beadCount.
   * Duplicates allowed and expected (the same bead at multiple positions).
   */
  beads: string[];
}
