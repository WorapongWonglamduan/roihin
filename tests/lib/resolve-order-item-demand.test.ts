import { describe, expect, it } from "vitest";
import { resolveOrderItemDemand } from "@/lib/inventory/resolve-demand";
import { OptionGroupKind } from "@/generated/prisma/enums";

describe("resolveOrderItemDemand", () => {
  it("resolves the product's own inventory item when it has no material options", () => {
    const product = { inventoryItemId: "product-inv", optionGroups: [] };
    const result = resolveOrderItemDemand(product, { sizeOptionId: null, wholePiece: {}, beads: [] });
    expect(result).toEqual([{ inventoryItemId: "product-inv" }]);
  });

  it("resolves the size option, whole-piece selections, and repeated bead selections", () => {
    const product = {
      inventoryItemId: null,
      optionGroups: [
        {
          id: "size-group",
          kind: OptionGroupKind.SIZE,
          options: [{ id: "size-s", inventoryItemId: "size-s-inv" }],
        },
        {
          id: "cord-group",
          kind: OptionGroupKind.WHOLE_PIECE,
          options: [{ id: "cord-black", inventoryItemId: "cord-black-inv" }],
        },
        {
          id: "bead-group",
          kind: OptionGroupKind.BEAD_CATALOG,
          options: [{ id: "bead-red", inventoryItemId: "bead-red-inv" }],
        },
      ],
    };

    const result = resolveOrderItemDemand(product, {
      sizeOptionId: "size-s",
      wholePiece: { "cord-group": "cord-black" },
      beads: ["bead-red", "bead-red"],
    });

    // Only inventoryItemId matters to the caller (accumulateInventoryDemand only reads that) —
    // the returned entries also carry the underlying option's `id`, which isn't part of the
    // contract, so assert on the field that is.
    expect(result.map((entry) => entry.inventoryItemId)).toEqual([
      "size-s-inv",
      "cord-black-inv",
      "bead-red-inv",
      "bead-red-inv",
      null,
    ]);
  });

  it("silently skips a selection that no longer resolves (e.g. option deleted since order placement)", () => {
    const product = {
      inventoryItemId: null,
      optionGroups: [{ id: "size-group", kind: OptionGroupKind.SIZE, options: [] }],
    };
    const result = resolveOrderItemDemand(product, { sizeOptionId: "gone", wholePiece: {}, beads: [] });
    expect(result).toEqual([{ inventoryItemId: null }]);
  });
});
