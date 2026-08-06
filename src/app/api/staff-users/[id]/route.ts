import bcrypt from "bcryptjs";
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
  const staffUser = await prisma.staffUser.findUnique({ where: { id }, include: { roles: true } });
  if (!staffUser) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(staffUser);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.STAFF_MANAGE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const staffUser = await prisma.$transaction(async (tx) => {
    await tx.staffUser.update({
      where: { id },
      data: {
        email: body.email,
        name: body.name,
        isActive: body.isActive ?? true,
        // Blank password on edit means "leave unchanged" — only rehash when a new one was typed.
        ...(body.password ? { passwordHash: await bcrypt.hash(body.password, 10) } : {}),
      },
    });

    if (Array.isArray(body.roleIds)) {
      await tx.staffUserRole.deleteMany({ where: { staffUserId: id } });
      await tx.staffUserRole.createMany({
        data: (body.roleIds as string[]).map((roleId) => ({ staffUserId: id, roleId })),
      });
    }

    return tx.staffUser.findUniqueOrThrow({ where: { id }, include: { roles: { include: { role: true } } } });
  });

  return NextResponse.json(staffUser);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || !hasPermission(session, PERMISSION.STAFF_MANAGE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  if (id === session.user.id) {
    return NextResponse.json({ message: "You cannot delete your own account" }, { status: 400 });
  }

  await prisma.staffUser.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
