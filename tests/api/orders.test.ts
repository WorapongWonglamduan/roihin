import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, POST } from "@/app/api/orders/route";
import { fakeCustomerSession, fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

function postOrder(body: unknown) {
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const shippingAddress = {
  recipientName: "Test Recipient",
  phone: "0812345678",
  addressLine: "123 Test Road",
  district: "Test District",
  province: "Bangkok",
  postalCode: "10110",
};

describe("POST /api/orders", () => {
  it("rejects a request from a non-customer session", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, []));

    const res = await POST(postOrder({ shippingAddress, items: [] }));
    expect(res.status).toBe(403);
  });

  it("recomputes price server-side, ignoring a tampered client price, and creates a pending_payment order", async () => {
    const { customer, product, sizeOption, beadOption } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));

    const res = await POST(
      postOrder({
        shippingAddress,
        items: [
          {
            productId: product.id,
            quantity: 1,
            unitPrice: 1, // tampered — must be ignored
            customization: { sizeOptionId: sizeOption.id, wholePiece: {}, beads: [beadOption.id, beadOption.id] },
          },
        ],
      }),
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    // basePrice 100 + size delta 0 + 2x bead delta 20 = 140
    expect(body.totalPrice).toBe("140");
    expect(body.status).toBe("pending_payment");

    const order = await prisma.order.findUniqueOrThrow({ where: { id: body.id } });
    expect(Number(order.totalPrice)).toBe(140);
  });

  it("decrements linked inventory stock transactionally", async () => {
    const { customer, product, sizeOption, beadOption, beadStock } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));

    await POST(
      postOrder({
        shippingAddress,
        items: [
          {
            productId: product.id,
            quantity: 1,
            customization: { sizeOptionId: sizeOption.id, wholePiece: {}, beads: [beadOption.id, beadOption.id] },
          },
        ],
      }),
    );

    const updated = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: beadStock.id } });
    expect(updated.stock).toBe(3); // started at 5, order used the bead option twice
  });

  it("returns 409 with shortages when requested quantity exceeds stock", async () => {
    const { customer, product, sizeOption, beadOption } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));

    const res = await POST(
      postOrder({
        shippingAddress,
        items: [
          {
            productId: product.id,
            quantity: 10, // 10x2 beads = 20 needed, only 5 in stock
            customization: { sizeOptionId: sizeOption.id, wholePiece: {}, beads: [beadOption.id, beadOption.id] },
          },
        ],
      }),
    );

    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.shortages).toEqual(
      expect.arrayContaining([expect.objectContaining({ available: 5, requested: 20 })]),
    );
  });
});

describe("GET /api/orders", () => {
  it("rejects a request without orders.view permission", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, []));

    const res = await GET(new NextRequest("http://localhost/api/orders"));
    expect(res.status).toBe(403);
  });

  it("lists orders for a staff user with orders.view permission", async () => {
    const { staffUser, customer, product, sizeOption, beadOption } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));
    await POST(
      postOrder({
        shippingAddress,
        items: [
          {
            productId: product.id,
            quantity: 1,
            customization: { sizeOptionId: sizeOption.id, wholePiece: {}, beads: [beadOption.id, beadOption.id] },
          },
        ],
      }),
    );

    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["orders.view"]));
    const res = await GET(new NextRequest("http://localhost/api/orders"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(1);
  });
});
