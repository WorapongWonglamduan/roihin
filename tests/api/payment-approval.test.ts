import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { POST as postOrder } from "@/app/api/orders/route";
import { POST as postSlip } from "@/app/api/orders/[id]/payment-slip/route";
import { POST as approvePayment } from "@/app/api/orders/[id]/approve-payment/route";
import { POST as rejectPayment } from "@/app/api/orders/[id]/reject-payment/route";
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

async function createOrder(customerId: string, productId: string, sizeOptionId: string, beadOptionId: string) {
  vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customerId));
  const req = new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      shippingAddress,
      items: [
        {
          productId,
          quantity: 1,
          customization: { sizeOptionId, wholePiece: {}, beads: [beadOptionId, beadOptionId] },
        },
      ],
    }),
  });
  const res = await postOrder(req);
  const body = await res.json();
  return body.id as string;
}

function withParams(orderId: string) {
  return { params: Promise.resolve({ id: orderId }) };
}

describe("payment slip + approve/reject flow", () => {
  it("lets the owning customer submit a slip, and blocks other customers", async () => {
    const { customer, product, sizeOption, beadOption } = await seedBasics();
    const orderId = await createOrder(customer.id, product.id, sizeOption.id, beadOption.id);

    const otherCustomer = await prisma.customer.create({ data: { email: "other@test.local", name: "Other" } });
    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(otherCustomer.id));
    const forbiddenRes = await postSlip(
      new NextRequest(`http://localhost/api/orders/${orderId}/payment-slip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentSlipUrl: "/uploads/slip.png" }),
      }),
      withParams(orderId),
    );
    expect(forbiddenRes.status).toBe(404);

    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));
    const res = await postSlip(
      new NextRequest(`http://localhost/api/orders/${orderId}/payment-slip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentSlipUrl: "/uploads/slip.png" }),
      }),
      withParams(orderId),
    );
    expect(res.status).toBe(200);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.paymentSlipUrl).toBe("/uploads/slip.png");
  });

  it("rejects approval without payments.approve permission", async () => {
    const { customer, staffUser, product, sizeOption, beadOption } = await seedBasics();
    const orderId = await createOrder(customer.id, product.id, sizeOption.id, beadOption.id);

    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["orders.view"]));
    const res = await approvePayment(new NextRequest("http://localhost", { method: "POST" }), withParams(orderId));
    expect(res.status).toBe(403);
  });

  it("rejects approval when no slip has been uploaded yet", async () => {
    const { customer, staffUser, product, sizeOption, beadOption } = await seedBasics();
    const orderId = await createOrder(customer.id, product.id, sizeOption.id, beadOption.id);

    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["payments.approve"]));
    const res = await approvePayment(new NextRequest("http://localhost", { method: "POST" }), withParams(orderId));
    expect(res.status).toBe(400);
  });

  it("approves a slipped order: status becomes paid, approver + timestamp recorded", async () => {
    const { customer, staffUser, product, sizeOption, beadOption } = await seedBasics();
    const orderId = await createOrder(customer.id, product.id, sizeOption.id, beadOption.id);

    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));
    await postSlip(
      new NextRequest(`http://localhost/api/orders/${orderId}/payment-slip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentSlipUrl: "/uploads/slip.png" }),
      }),
      withParams(orderId),
    );

    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["payments.approve"]));
    const res = await approvePayment(new NextRequest("http://localhost", { method: "POST" }), withParams(orderId));
    expect(res.status).toBe(200);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("paid");
    expect(order.paymentApprovedById).toBe(staffUser.id);
    expect(order.paymentApprovedAt).not.toBeNull();
  });

  it("rejects a slipped order: stays pending_payment, slip cleared, reason stored", async () => {
    const { customer, staffUser, product, sizeOption, beadOption } = await seedBasics();
    const orderId = await createOrder(customer.id, product.id, sizeOption.id, beadOption.id);

    vi.mocked(getServerSession).mockResolvedValue(fakeCustomerSession(customer.id));
    await postSlip(
      new NextRequest(`http://localhost/api/orders/${orderId}/payment-slip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentSlipUrl: "/uploads/slip.png" }),
      }),
      withParams(orderId),
    );

    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["payments.approve"]));
    const res = await rejectPayment(
      new NextRequest("http://localhost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Amount does not match" }),
      }),
      withParams(orderId),
    );
    expect(res.status).toBe(200);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("pending_payment");
    expect(order.paymentSlipUrl).toBeNull();
    expect(order.paymentRejectedReason).toBe("Amount does not match");
  });
});
