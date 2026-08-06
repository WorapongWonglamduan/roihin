import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.principal !== "customer") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.customerId !== session.user.id) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  if (order.status !== "pending_payment") {
    return NextResponse.json({ message: "This order is no longer awaiting payment" }, { status: 409 });
  }

  const body = await req.json();
  const paymentSlipUrl = body.paymentSlipUrl;
  if (typeof paymentSlipUrl !== "string" || !paymentSlipUrl) {
    return NextResponse.json({ message: "Invalid slip URL" }, { status: 400 });
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { paymentSlipUrl, paymentRejectedReason: null },
  });

  return NextResponse.json(updated);
}
