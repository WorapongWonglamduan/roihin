import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

  const body = await req.json();
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!reason) {
    return NextResponse.json({ message: "A rejection reason is required" }, { status: 400 });
  }

  // Stays pending_payment (not cancelled) — the customer can see the reason and re-upload a
  // corrected slip.
  const updated = await prisma.order.update({
    where: { id },
    data: { paymentSlipUrl: null, paymentRejectedReason: reason },
  });

  return NextResponse.json(updated);
}
