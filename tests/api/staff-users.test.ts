import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { GET, POST } from "@/app/api/staff-users/route";
import { DELETE, PATCH } from "@/app/api/staff-users/[id]/route";
import { fakeStaffSession, resetDb, seedBasics } from "../helpers/fixtures";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

afterEach(resetDb);

function withParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe("staff-users API", () => {
  it("rejects requests without staff.manage permission", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["orders.view"]));

    const res = await GET(new NextRequest("http://localhost/api/staff-users"));
    expect(res.status).toBe(403);
  });

  it("creates a staff user with hashed password and assigned roles", async () => {
    const { staffUser, role } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["staff.manage"]));

    const res = await POST(
      new NextRequest("http://localhost/api/staff-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "new@test.local", name: "New Staff", password: "s3cret!", roleIds: [role.id] }),
      }),
    );
    expect(res.status).toBe(201);
    const created = await res.json();

    const row = await prisma.staffUser.findUniqueOrThrow({ where: { id: created.id }, include: { roles: true } });
    expect(row.passwordHash).not.toBe("s3cret!");
    expect(await bcrypt.compare("s3cret!", row.passwordHash)).toBe(true);
    expect(row.roles).toHaveLength(1);
  });

  it("leaves the password unchanged when PATCH omits it, and replaces roles when roleIds is given", async () => {
    const { staffUser } = await seedBasics();
    const originalHash = staffUser.passwordHash;
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["staff.manage"]));

    const otherRole = await prisma.role.create({ data: { name: "Other", permissions: [] } });

    const res = await PATCH(
      new NextRequest("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: staffUser.email, name: "Renamed", isActive: true, roleIds: [otherRole.id] }),
      }),
      withParams(staffUser.id),
    );
    expect(res.status).toBe(200);

    const row = await prisma.staffUser.findUniqueOrThrow({ where: { id: staffUser.id }, include: { roles: true } });
    expect(row.passwordHash).toBe(originalHash);
    expect(row.roles.map((r) => r.roleId)).toEqual([otherRole.id]);
  });

  it("refuses to let a staff user delete their own account", async () => {
    const { staffUser } = await seedBasics();
    vi.mocked(getServerSession).mockResolvedValue(fakeStaffSession(staffUser.id, ["staff.manage"]));

    const res = await DELETE(new NextRequest("http://localhost", { method: "DELETE" }), withParams(staffUser.id));
    expect(res.status).toBe(400);
  });
});
