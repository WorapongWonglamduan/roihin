import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OptionGroupKind } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  const group = await prisma.optionGroup.findUnique({
    where: { id: body.optionGroupId },
    include: { product: true },
  });
  if (!group) {
    return NextResponse.json({ message: "Option group not found" }, { status: 400 });
  }

  // BEAD_CATALOG/WHOLE_PIECE options represent real physical materials — a stock quantity is
  // mandatory. SIZE options are a wrist-size preset, not a material, so they stay exempt.
  const requiresStock = group.kind !== OptionGroupKind.SIZE;
  const hasStockValue = body.stockQuantity !== undefined && body.stockQuantity !== null && body.stockQuantity !== "";
  if (requiresStock && (!hasStockValue || Number(body.stockQuantity) < 0)) {
    return NextResponse.json({ message: "This option requires a stock quantity." }, { status: 400 });
  }

  const option = await prisma.$transaction(async (tx) => {
    let inventoryItemId: string | null = null;
    if (hasStockValue) {
      const inventoryItem = await tx.inventoryItem.create({
        data: { nameI18n: body.labelI18n, stock: Math.max(0, Math.floor(Number(body.stockQuantity))) },
      });
      inventoryItemId = inventoryItem.id;
    }

    // Once a product gains its first material-bearing option, stock moves to being tracked
    // per-option instead — drop the product's own InventoryItem (created mandatorily at product
    // creation, before any options existed) so it isn't double-counted alongside the option's.
    if (requiresStock && group.product.inventoryItemId) {
      await tx.product.update({ where: { id: group.product.id }, data: { inventoryItemId: null } });
      await tx.inventoryItem.delete({ where: { id: group.product.inventoryItemId } });
    }

    return tx.option.create({
      data: {
        optionGroupId: body.optionGroupId,
        labelI18n: body.labelI18n,
        priceDelta: body.priceDelta ?? 0,
        meshRef: body.meshRef || null,
        beadCount: body.beadCount ?? null,
        inventoryItemId,
      },
    });
  });

  return NextResponse.json(option, { status: 201 });
}
