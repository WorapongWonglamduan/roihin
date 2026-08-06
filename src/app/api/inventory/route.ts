import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.INVENTORY_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { page, limit } = parsePagination(req.nextUrl.searchParams);

  const [data, total] = await Promise.all([
    prisma.inventoryItem.findMany({
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { option: { include: { optionGroup: { include: { product: true } } } }, product: true },
    }),
    prisma.inventoryItem.count(),
  ]);

  return NextResponse.json({ data, total });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.INVENTORY_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const inventoryItem = await prisma.inventoryItem.create({
    data: {
      nameI18n: body.nameI18n,
      stock: Math.max(0, Math.floor(Number(body.stock) || 0)),
      lowStockThreshold: body.lowStockThreshold != null && body.lowStockThreshold !== "" ? Math.max(0, Math.floor(Number(body.lowStockThreshold))) : null,
    },
  });

  return NextResponse.json(inventoryItem, { status: 201 });
}
