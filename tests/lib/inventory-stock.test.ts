import { afterEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { accumulateInventoryDemand, findStockShortages } from "@/lib/inventory/stock";
import { resetDb } from "../helpers/fixtures";

afterEach(resetDb);

describe("accumulateInventoryDemand", () => {
  it("scales demand by quantity and accumulates repeats of the same inventory item", () => {
    const demand = new Map<string, number>();
    accumulateInventoryDemand(demand, [{ inventoryItemId: "a" }, { inventoryItemId: "b" }], 2);
    accumulateInventoryDemand(demand, [{ inventoryItemId: "a" }], 3);
    expect(demand.get("a")).toBe(5);
    expect(demand.get("b")).toBe(2);
  });

  it("ignores options with no linked inventory item", () => {
    const demand = new Map<string, number>();
    accumulateInventoryDemand(demand, [{ inventoryItemId: null }], 5);
    expect(demand.size).toBe(0);
  });
});

describe("findStockShortages", () => {
  it("reports only items where demand exceeds available stock", async () => {
    const scarce = await prisma.inventoryItem.create({ data: { nameI18n: { en: "Scarce" }, stock: 2 } });
    const plentiful = await prisma.inventoryItem.create({ data: { nameI18n: { en: "Plentiful" }, stock: 100 } });

    const demand = new Map([
      [scarce.id, 5],
      [plentiful.id, 5],
    ]);

    const shortages = await findStockShortages(demand);

    expect(shortages).toHaveLength(1);
    expect(shortages[0]).toMatchObject({ available: 2, requested: 5 });
  });
});
