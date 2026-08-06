import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { GET, POST } from "@/app/api/roles/route";
import { DELETE } from "@/app/api/roles/[id]/route";
import { fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

function withParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("roles API", () => {
  it("rejects requests without staff.manage permission", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["orders.view"]));

    const res = await GET(new NextRequest("http://localhost/api/roles"));
    expect(res.status).toBe(403);
  });

  it("creates and lists roles", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["staff.manage"]));

    const createRes = await POST(
      new NextRequest("http://localhost/api/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Warehouse", permissions: ["inventory.view", "inventory.edit"] }),
      }),
    );
    expect(createRes.status).toBe(201);

    const listRes = await GET(new NextRequest("http://localhost/api/roles"));
    const body = await listRes.json();
    // seedBasics already created one "Admin" role, plus the one just created
    expect(body.total).toBe(2);
  });

  it("refuses to delete a role still assigned to a staff user", async () => {
    const { staffUser, role } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["staff.manage"]));

    const res = await DELETE(new NextRequest("http://localhost", { method: "DELETE" }), withParams(role.id));
    expect(res.status).toBe(409);

    const stillExists = await prisma.role.findUnique({ where: { id: role.id } });
    expect(stillExists).not.toBeNull();
  });
});
