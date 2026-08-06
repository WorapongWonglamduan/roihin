import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || !hasPermission(session, PERMISSION.INVENTORY_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const direction = body.direction === "out" ? "out" : body.direction === "in" ? "in" : null;
  const quantity = Math.floor(Number(body.quantity));
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";

  if (!direction || !Number.isFinite(quantity) || quantity <= 0 || !reason) {
    return NextResponse.json({ message: "Invalid adjustment" }, { status: 400 });
  }

  const exists = await prisma.inventoryItem.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ message: "Not found" }, { status: 404 });

  try {
    const movement = await prisma.$transaction(async (tx) => {
      let updated;
      if (direction === "out") {
        const result = await tx.inventoryItem.updateMany({
          where: { id, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (result.count === 0) {
          throw new InsufficientStockError();
        }
        updated = await tx.inventoryItem.findUniqueOrThrow({ where: { id } });
      } else {
        updated = await tx.inventoryItem.update({ where: { id }, data: { stock: { increment: quantity } } });
      }

      const delta = direction === "out" ? -quantity : quantity;
      return tx.stockMovement.create({
        data: {
          inventoryItemId: id,
          type: "manual_adjustment",
          delta,
          quantityBefore: updated.stock - delta,
          quantityAfter: updated.stock,
          note: reason,
          createdById: session.user.id,
        },
      });
    });

    return NextResponse.json(movement, { status: 201 });
  } catch (err) {
    if (err instanceof InsufficientStockError) {
      return NextResponse.json({ message: "Not enough stock for this adjustment" }, { status: 409 });
    }
    throw err;
  }
}

class InsufficientStockError extends Error {}
