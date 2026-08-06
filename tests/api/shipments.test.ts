import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET } from "@/app/api/shipments/route";
import { GET as getOne, PUT } from "@/app/api/shipments/[orderId]/route";
import { fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

function withParams(orderId: string) {
  return { params: Promise.resolve({ orderId }) };
}

async function createOrder(customerId: string, status: string) {
  return prisma.order.create({
    data: {
      customerId,
      status: status as never,
      totalPrice: 100,
      shippingAddress: { recipientName: "x", phone: "x", addressLine: "x", district: "x", province: "x", postalCode: "x" },
    },
  });
}

describe("shipments API", () => {
  it("rejects requests without shipments.view/edit permission", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["orders.view"]));

    const res = await GET(new NextRequest("http://localhost/api/shipments"));
    expect(res.status).toBe(403);
  });

  it("lists only orders in a shippable status", async () => {
    const { staffUser, customer } = await seedBasics();
    await createOrder(customer.id, "pending_payment");
    const shippable = await createOrder(customer.id, "in_production");
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["shipments.view"]));

    const res = await GET(new NextRequest("http://localhost/api/shipments"));
    const body = await res.json();
    expect(body.total).toBe(1);
    expect(body.data[0].id).toBe(shippable.id);
  });

  it("upserts a shipment on first save (no row exists yet), then updates it on the next", async () => {
    const { staffUser, customer } = await seedBasics();
    const order = await createOrder(customer.id, "in_production");
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["shipments.view", "shipments.edit"]));

    const firstRes = await PUT(
      new NextRequest("http://localhost", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courier: "Kerry", trackingNumber: "TH123", status: "preparing" }),
      }),
      withParams(order.id),
    );
    expect(firstRes.status).toBe(200);
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(1);

    const secondRes = await PUT(
      new NextRequest("http://localhost", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courier: "Kerry", trackingNumber: "TH123", status: "shipped" }),
      }),
      withParams(order.id),
    );
    expect(secondRes.status).toBe(200);
    expect(await prisma.shipment.count({ where: { orderId: order.id } })).toBe(1);

    const getRes = await getOne(new NextRequest("http://localhost"), withParams(order.id));
    const body = await getRes.json();
    expect(body.shipment.status).toBe("shipped");
  });
});
