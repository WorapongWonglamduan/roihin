import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || !hasPermission(session, PERMISSION.PAYMENTS_APPROVE)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (order.status !== "pending_payment") {
    return NextResponse.json({ message: "This order is no longer awaiting payment" }, { status: 409 });
  }
  if (!order.paymentSlipUrl) {
    return NextResponse.json({ message: "No payment slip uploaded yet" }, { status: 400 });
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: "paid",
      paymentApprovedAt: new Date(),
      paymentApprovedById: session.user.id,
    },
  });

  return NextResponse.json(updated);
}
