import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.option.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  // Stock is never written here — the option's linked InventoryItem (already set at creation,
  // see POST /api/options) only ever changes via Inventory's ledger-tracked adjust flow
  // (POST /api/inventory/[id]/adjust) from now on.
  const option = await prisma.option.update({
    where: { id },
    data: {
      labelI18n: body.labelI18n,
      priceDelta: body.priceDelta,
      meshRef: body.meshRef || null,
      beadCount: body.beadCount ?? null,
    },
  });

  return NextResponse.json(option);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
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
      await tx.inventoryItem
        .delete({ where: { id: existing.inventoryItemId } })
        .catch(() => {});
    }
  });

  return NextResponse.json({ success: true });
}
