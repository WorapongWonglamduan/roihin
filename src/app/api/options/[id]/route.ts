import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OptionGroupKind } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.option.findUnique({ where: { id }, include: { optionGroup: true } });
  if (!existing) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const requiresStock = existing.optionGroup.kind !== OptionGroupKind.SIZE;
  const hasStockValue = body.stockQuantity !== undefined && body.stockQuantity !== null && body.stockQuantity !== "";
  if (requiresStock && (!hasStockValue || Number(body.stockQuantity) < 0)) {
    return NextResponse.json({ message: "This option requires a stock quantity." }, { status: 400 });
  }

  const option = await prisma.$transaction(async (tx) => {
    let inventoryItemId = existing.inventoryItemId;

    if (hasStockValue) {
      const stock = Math.max(0, Math.floor(Number(body.stockQuantity)));
      if (inventoryItemId) {
        await tx.inventoryItem.update({ where: { id: inventoryItemId }, data: { stock, nameI18n: body.labelI18n } });
      } else {
        const inventoryItem = await tx.inventoryItem.create({ data: { nameI18n: body.labelI18n, stock } });
        inventoryItemId = inventoryItem.id;
      }
    }

    return tx.option.update({
      where: { id },
      data: {
        labelI18n: body.labelI18n,
        priceDelta: body.priceDelta,
        meshRef: body.meshRef || null,
        beadCount: body.beadCount ?? null,
        inventoryItemId,
      },
    });
  });

  return NextResponse.json(option);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.option.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.option.delete({ where: { id } });
    if (existing.inventoryItemId) {
      await tx.inventoryItem.delete({ where: { id: existing.inventoryItemId } }).catch(() => {});
    }
  });

  return NextResponse.json({ success: true });
}
