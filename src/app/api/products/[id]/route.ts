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

  // Stock is never touched here — it's exclusively managed via Inventory's ledger-tracked adjust
  // flow (StockMovement), whether or not this product still has its own InventoryItem (a null
  // inventoryItemId just means it already gained its first material-bearing option — see
  // POST /api/options — and stock tracking moved to the per-option InventoryItems instead).
  // `type` is also never touched here — it's a create-time-only decision (see ProductManageDialog).
  const product = await prisma.product.update({
    where: { id },
    data: {
      slug: body.slug,
      nameI18n: body.nameI18n,
      descriptionI18n: body.descriptionI18n ?? {},
      basePrice: body.basePrice,
      requiresModel: body.requiresModel ?? true,
      isActive: body.isActive,
    },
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

  const orderItemCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderItemCount > 0) {
    return NextResponse.json(
      { message: "Cannot delete a product that already has orders. Deactivate it instead." },
      { status: 409 },
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.delete({ where: { id } });
    if (existing.inventoryItemId) {
      await tx.inventoryItem.delete({ where: { id: existing.inventoryItemId } }).catch(() => {});
    }
  });

  return NextResponse.json({ success: true });
}
