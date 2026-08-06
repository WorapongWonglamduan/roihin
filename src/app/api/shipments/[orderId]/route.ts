import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.SHIPMENTS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { orderId } = await params;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true, shipment: true },
  });
  if (!order) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(order);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.SHIPMENTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { orderId } = await params;
  const body = await req.json();
  const data = { courier: body.courier || null, trackingNumber: body.trackingNumber || null, status: body.status };

  // No Shipment row exists until the first save — upsert rather than update.
  const shipment = await prisma.shipment.upsert({
    where: { orderId },
    update: data,
    create: { orderId, ...data },
  });

  return NextResponse.json(shipment);
}
