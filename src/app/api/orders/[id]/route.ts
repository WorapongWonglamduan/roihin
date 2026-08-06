import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { OrderStatus } from "@/generated/prisma/enums";
import { restockOrderItems } from "@/lib/inventory/restock";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.ORDERS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      items: {
        include: {
          product: { include: { optionGroups: { include: { options: true } } } },
        },
      },
      shipment: true,
    },
  });

  if (!order) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(order);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.ORDERS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const current = await prisma.order.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ message: "Not found" }, { status: 404 });

  // Cancelling an order releases everything it reserved at checkout — restock only on the
  // transition INTO cancelled (not already cancelled → cancelled again), and only here, not on
  // payment-slip rejection (that intentionally keeps the order live so the customer can
  // re-upload; releasing stock immediately would risk approving a corrected slip against stock
  // someone else already bought).
  const isCancelling = body.status === OrderStatus.cancelled && current.status !== OrderStatus.cancelled;

  const order = await prisma.$transaction(async (tx) => {
    if (isCancelling) {
      const orderWithItems = await tx.order.findUniqueOrThrow({
        where: { id },
        include: { items: { include: { product: { include: { optionGroups: { include: { options: true } } } } } } },
      });
      await restockOrderItems(tx, orderWithItems);
    }

    return tx.order.update({ where: { id }, data: { status: body.status } });
  });

  return NextResponse.json(order);
}
