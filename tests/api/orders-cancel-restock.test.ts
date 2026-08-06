import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { POST as postOrder } from "@/app/api/orders/route";
import { PATCH as patchOrder } from "@/app/api/orders/[id]/route";
import { fakeCustomerSession, fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

const shippingAddress = {
  recipientName: "Test Recipient",
  phone: "0812345678",
  addressLine: "123 Test Road",
  district: "Test District",
  province: "Bangkok",
  postalCode: "10110",
};

function withParams(orderId: string) {
  return { params: Promise.resolve({ id: orderId }) };
}

describe("cancelling an order restocks it", () => {
  it("decrements stock + writes an order movement at checkout, then restores stock + writes a restock movement on cancel", async () => {
    const { customer, staffUser, product, sizeOption, beadOption, beadStock } = await seedBasics();

    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));
    const createRes = await postOrder(
      new NextRequest("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress,
          items: [
            {
              productId: product.id,
              quantity: 1,
              customization: { sizeOptionId: sizeOption.id, wholePiece: {}, beads: [beadOption.id, beadOption.id] },
            },
          ],
        }),
      }),
    );
    const order = await createRes.json();

    const afterCheckout = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: beadStock.id } });
    expect(afterCheckout.stock).toBe(3); // started at 5, order used the bead option twice

    const orderMovement = await prisma.stockMovement.findFirstOrThrow({
      where: { inventoryItemId: beadStock.id, type: "order" },
    });
    expect(orderMovement.delta).toBe(-2);
    expect(orderMovement.quantityBefore).toBe(5);
    expect(orderMovement.quantityAfter).toBe(3);
    expect(orderMovement.orderId).toBe(order.id);

    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["orders.edit"]));
    const cancelRes = await patchOrder(
      new NextRequest("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      }),
      withParams(order.id),
    );
    expect(cancelRes.status).toBe(200);

    const afterCancel = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: beadStock.id } });
    expect(afterCancel.stock).toBe(5); // fully restored

    const restockMovement = await prisma.stockMovement.findFirstOrThrow({
      where: { inventoryItemId: beadStock.id, type: "restock" },
    });
    expect(restockMovement.delta).toBe(2);
    expect(restockMovement.quantityBefore).toBe(3);
    expect(restockMovement.quantityAfter).toBe(5);
    expect(restockMovement.orderId).toBe(order.id);

    // A second cancel PATCH on an already-cancelled order must not double-restock.
    const secondCancelRes = await patchOrder(
      new NextRequest("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      }),
      withParams(order.id),
    );
    expect(secondCancelRes.status).toBe(200);

    const afterSecondCancel = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: beadStock.id } });
    expect(afterSecondCancel.stock).toBe(5); // unchanged
    const restockMovementCount = await prisma.stockMovement.count({
      where: { inventoryItemId: beadStock.id, type: "restock" },
    });
    expect(restockMovementCount).toBe(1);
  });
});
