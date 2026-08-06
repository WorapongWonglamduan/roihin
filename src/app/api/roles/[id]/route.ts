import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.STAFF_MANAGE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(role);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.STAFF_MANAGE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const role = await prisma.role.update({
    where: { id },
    data: { name: body.name, permissions: Array.isArray(body.permissions) ? body.permissions : [] },
  });

  return NextResponse.json(role);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.STAFF_MANAGE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const assignedCount = await prisma.staffUserRole.count({ where: { roleId: id } });
  if (assignedCount > 0) {
    return NextResponse.json({ message: "This role is still assigned to staff users" }, { status: 409 });
  }

  await prisma.role.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
