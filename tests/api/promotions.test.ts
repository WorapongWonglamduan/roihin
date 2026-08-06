import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, POST } from "@/app/api/promotions/route";
import { DELETE, PATCH } from "@/app/api/promotions/[id]/route";
import { fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

function withParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("promotions API", () => {
  it("rejects requests without promotions.view/edit permission", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["orders.view"]));

    const getRes = await GET(new NextRequest("http://localhost/api/promotions"));
    expect(getRes.status).toBe(403);

    const postRes = await POST(
      new NextRequest("http://localhost/api/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "X", discountType: "percentage", discountValue: 10 }),
      }),
    );
    expect(postRes.status).toBe(403);
  });

  it("creates a promotion, converting date-string fields to real dates", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["promotions.view", "promotions.edit"]));

    const res = await POST(
      new NextRequest("http://localhost/api/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "WELCOME10",
          discountType: "percentage",
          discountValue: 10,
          isActive: true,
          startsAt: "2026-01-01",
          endsAt: "2026-12-31",
        }),
      }),
    );
    expect(res.status).toBe(201);
    const created = await res.json();

    const row = await prisma.promotion.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.startsAt?.toISOString().slice(0, 10)).toBe("2026-01-01");
    expect(row.endsAt?.toISOString().slice(0, 10)).toBe("2026-12-31");
    expect(Number(row.discountValue)).toBe(10);
  });

  it("updates and deletes a promotion", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["promotions.view", "promotions.edit"]));

    const promotion = await prisma.promotion.create({
      data: { code: "OLD", discountType: "fixed_amount", discountValue: 50, isActive: true },
    });

    const patchRes = await PATCH(
      new NextRequest("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "NEW", discountType: "fixed_amount", discountValue: 75, isActive: false }),
      }),
      withParams(promotion.id),
    );
    expect(patchRes.status).toBe(200);

    const updated = await prisma.promotion.findUniqueOrThrow({ where: { id: promotion.id } });
    expect(updated.code).toBe("NEW");
    expect(updated.isActive).toBe(false);

    const deleteRes = await DELETE(new NextRequest("http://localhost", { method: "DELETE" }), withParams(promotion.id));
    expect(deleteRes.status).toBe(200);
    expect(await prisma.promotion.findUnique({ where: { id: promotion.id } })).toBeNull();
  });
});
