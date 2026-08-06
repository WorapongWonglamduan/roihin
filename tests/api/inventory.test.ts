import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { POST } from "@/app/api/inventory/route";
import { PATCH } from "@/app/api/inventory/[id]/route";
import { fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

function withParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("inventory API — lowStockThreshold", () => {
  it("persists a lowStockThreshold on create, and clears it back to null on update when omitted", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["inventory.edit"]));

    const createRes = await POST(
      new NextRequest("http://localhost/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nameI18n: { en: "Rare stone" }, stock: 10, lowStockThreshold: 20 }),
      }),
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.lowStockThreshold).toBe(20);

    const patchRes = await PATCH(
      new NextRequest("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nameI18n: { en: "Rare stone" }, stock: 10 }),
      }),
      withParams(created.id),
    );
    expect(patchRes.status).toBe(200);

    const row = await prisma.inventoryItem.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.lowStockThreshold).toBeNull();
  });
});
