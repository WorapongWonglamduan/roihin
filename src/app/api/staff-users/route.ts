import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.STAFF_MANAGE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { page, limit } = parsePagination(req.nextUrl.searchParams);
  const search = req.nextUrl.searchParams.get("search")?.trim();

  const where: Prisma.StaffUserWhereInput = search
    ? { OR: [{ email: { contains: search, mode: "insensitive" } }, { name: { contains: search, mode: "insensitive" } }] }
    : {};

  const [data, total] = await Promise.all([
    prisma.staffUser.findMany({
      where,
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { roles: { include: { role: true } } },
    }),
    prisma.staffUser.count({ where }),
  ]);

  return NextResponse.json({ data, total });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.STAFF_MANAGE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  if (!body.password) {
    return NextResponse.json({ message: "Password is required" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  const roleIds: string[] = Array.isArray(body.roleIds) ? body.roleIds : [];

  const staffUser = await prisma.staffUser.create({
    data: {
      email: body.email,
      name: body.name,
      passwordHash,
      isActive: body.isActive ?? true,
      roles: { create: roleIds.map((roleId) => ({ roleId })) },
    },
  });

  return NextResponse.json(staffUser, { status: 201 });
}
