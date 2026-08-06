import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.INVENTORY_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const inventoryItem = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!inventoryItem) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(inventoryItem);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.INVENTORY_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const inventoryItem = await prisma.inventoryItem.update({
    where: { id },
    data: {
      nameI18n: body.nameI18n,
      stock: Math.max(0, Math.floor(Number(body.stock) || 0)),
      lowStockThreshold: body.lowStockThreshold != null && body.lowStockThreshold !== "" ? Math.max(0, Math.floor(Number(body.lowStockThreshold))) : null,
    },
  });

  return NextResponse.json(inventoryItem);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.INVENTORY_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  await prisma.inventoryItem.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
