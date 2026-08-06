import { describe, expect, it } from "vitest";
import { calculatePrice } from "@/lib/pricing/calculate-price";

describe("calculatePrice", () => {
  it("returns the base price when no options are selected", () => {
    expect(calculatePrice(100, [])).toBe(100);
  });

  it("sums the base price with every selected option's delta", () => {
    expect(calculatePrice(100, [{ priceDelta: 20 }, { priceDelta: -5 }])).toBe(115);
  });
});
