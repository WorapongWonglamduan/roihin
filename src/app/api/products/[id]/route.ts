import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { inventoryItem: true, media: { orderBy: { sortOrder: "asc" } } },
  });
  if (!product) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(product);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const hasStockValue = body.stockQuantity !== undefined && body.stockQuantity !== null && body.stockQuantity !== "";

  const product = await prisma.$transaction(async (tx) => {
    let inventoryItemId = existing.inventoryItemId;

    if (hasStockValue) {
      const stock = Math.max(0, Math.floor(Number(body.stockQuantity)));
      if (inventoryItemId) {
        await tx.inventoryItem.update({ where: { id: inventoryItemId }, data: { stock, nameI18n: body.nameI18n } });
      } else {
        const inventoryItem = await tx.inventoryItem.create({ data: { nameI18n: body.nameI18n, stock } });
        inventoryItemId = inventoryItem.id;
      }
    }

    return tx.product.update({
      where: { id },
      data: {
        slug: body.slug,
        nameI18n: body.nameI18n,
        descriptionI18n: body.descriptionI18n ?? {},
        basePrice: body.basePrice,
        modelUrl: body.modelUrl,
        coverImageUrl: body.coverImageUrl || null,
        isActive: body.isActive,
        inventoryItemId,
      },
    });
  });

  return NextResponse.json(product);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.delete({ where: { id } });
    if (existing.inventoryItemId) {
      await tx.inventoryItem.delete({ where: { id: existing.inventoryItemId } }).catch(() => {});
    }
  });

  return NextResponse.json({ success: true });
}
