import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { POST as adjust } from "@/app/api/inventory/[id]/adjust/route";
import { GET as getMovements } from "@/app/api/inventory/[id]/movements/route";
import { fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

function withParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

function adjustReq(body: unknown) {
  return new NextRequest("http://localhost", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/inventory/[id]/adjust", () => {
  it("rejects requests without inventory.edit permission", async () => {
    const { staffUser, beadStock } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.view"]));

    const res = await adjust(adjustReq({ direction: "in", quantity: 5, reason: "test" }), withParams(beadStock.id));
    expect(res.status).toBe(403);
  });

  it("rejects a request missing a reason", async () => {
    const { staffUser, beadStock } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.edit"]));

    const res = await adjust(adjustReq({ direction: "in", quantity: 5, reason: "" }), withParams(beadStock.id));
    expect(res.status).toBe(400);
  });

  it("increments stock for direction 'in' and writes a manual_adjustment movement", async () => {
    const { staffUser, beadStock } = await seedBasics(); // starts at stock 5
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.edit"]));

    const res = await adjust(
      adjustReq({ direction: "in", quantity: 10, reason: "New shipment received" }),
      withParams(beadStock.id),
    );
    expect(res.status).toBe(201);

    const updated = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: beadStock.id } });
    expect(updated.stock).toBe(15);

    const movement = await prisma.stockMovement.findFirstOrThrow({ where: { inventoryItemId: beadStock.id } });
    expect(movement.type).toBe("manual_adjustment");
    expect(movement.delta).toBe(10);
    expect(movement.quantityBefore).toBe(5);
    expect(movement.quantityAfter).toBe(15);
    expect(movement.note).toBe("New shipment received");
    expect(movement.createdById).toBe(staffUser.id);
  });

  it("decrements stock for direction 'out' when enough is available", async () => {
    const { staffUser, beadStock } = await seedBasics(); // starts at stock 5
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.edit"]));

    const res = await adjust(adjustReq({ direction: "out", quantity: 3, reason: "Damaged" }), withParams(beadStock.id));
    expect(res.status).toBe(201);

    const updated = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: beadStock.id } });
    expect(updated.stock).toBe(2);
  });

  it("returns 409 and writes no movement when 'out' would go negative", async () => {
    const { staffUser, beadStock } = await seedBasics(); // starts at stock 5
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.edit"]));

    const res = await adjust(adjustReq({ direction: "out", quantity: 999, reason: "Oops" }), withParams(beadStock.id));
    expect(res.status).toBe(409);

    const updated = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: beadStock.id } });
    expect(updated.stock).toBe(5);
    expect(await prisma.stockMovement.count({ where: { inventoryItemId: beadStock.id } })).toBe(0);
  });
});

describe("GET /api/inventory/[id]/movements", () => {
  it("lists movements newest-first", async () => {
    const { staffUser, beadStock } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.edit"]));

    await adjust(adjustReq({ direction: "in", quantity: 1, reason: "first" }), withParams(beadStock.id));
    await adjust(adjustReq({ direction: "in", quantity: 1, reason: "second" }), withParams(beadStock.id));

    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.view"]));
    const res = await getMovements(new NextRequest("http://localhost"), withParams(beadStock.id));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(2);
    expect(body.data[0].note).toBe("second");
    expect(body.data[1].note).toBe("first");
  });
});
