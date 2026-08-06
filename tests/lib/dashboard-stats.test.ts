import { afterEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { getDashboardStats } from "@/lib/dashboard/get-stats";
import { resetDb, seedBasics } from "../helpers/fixtures";

afterEach(resetDb);

const shippingAddress = {
  recipientName: "x",
  phone: "x",
  addressLine: "x",
  district: "x",
  province: "x",
  postalCode: "x",
};

describe("getDashboardStats", () => {
  it("counts today's non-cancelled orders and sums their revenue, excluding cancelled ones", async () => {
    const { customer } = await seedBasics();
    await prisma.order.create({
      data: { customerId: customer.id, status: "pending_payment", totalPrice: 100, shippingAddress },
    });
    await prisma.order.create({
      data: { customerId: customer.id, status: "paid", totalPrice: 200, shippingAddress },
    });
    await prisma.order.create({
      data: { customerId: customer.id, status: "cancelled", totalPrice: 9999, shippingAddress },
    });

    const stats = await getDashboardStats();
    expect(stats.todayOrderCount).toBe(2);
    expect(stats.todayRevenue).toBe(300);
  });

  it("counts orders in pending_payment/pending_review as pending", async () => {
    const { customer } = await seedBasics();
    await prisma.order.create({ data: { customerId: customer.id, status: "pending_payment", totalPrice: 1, shippingAddress } });
    await prisma.order.create({ data: { customerId: customer.id, status: "pending_review", totalPrice: 1, shippingAddress } });
    await prisma.order.create({ data: { customerId: customer.id, status: "shipped", totalPrice: 1, shippingAddress } });

    const stats = await getDashboardStats();
    expect(stats.pendingOrderCount).toBe(2);
  });

  it("counts inventory items below the low-stock threshold", async () => {
    await seedBasics(); // creates two InventoryItem rows with stock 10 and 5 — both >= threshold(5) except the 5 itself is not < 5
    await prisma.inventoryItem.create({ data: { nameI18n: { en: "Almost gone" }, stock: 1 } });

    const stats = await getDashboardStats();
    expect(stats.lowStockCount).toBe(1);
  });

  it("respects a per-item lowStockThreshold that differs from the global constant", async () => {
    // Below its own threshold (10) but above the global constant (5) — must still count.
    await prisma.inventoryItem.create({ data: { nameI18n: { en: "Custom threshold" }, stock: 8, lowStockThreshold: 10 } });
    // Above its own threshold (2) but below the global constant (5) — must NOT count.
    await prisma.inventoryItem.create({ data: { nameI18n: { en: "Loose threshold" }, stock: 3, lowStockThreshold: 2 } });

    const stats = await getDashboardStats();
    expect(stats.lowStockCount).toBe(1);
  });
});
