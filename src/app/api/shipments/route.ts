import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { OrderStatus } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";

// Orders don't get a Shipment row until staff first save one (see [orderId]/route.ts's upsert),
// so this lists orders themselves — not the Shipment table — filtered to statuses where shipping
// is actually relevant.
const SHIPPABLE_STATUSES: OrderStatus[] = [OrderStatus.in_production, OrderStatus.shipped, OrderStatus.completed];

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.SHIPMENTS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { page, limit } = parsePagination(req.nextUrl.searchParams);
  const search = req.nextUrl.searchParams.get("search")?.trim();

  const where: Prisma.OrderWhereInput = {
    status: { in: SHIPPABLE_STATUSES },
    ...(search
      ? {
          OR: [
            { id: { contains: search, mode: "insensitive" } },
            { customer: { email: { contains: search, mode: "insensitive" } } },
            { customer: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { customer: true, shipment: true },
    }),
    prisma.order.count({ where }),
  ]);

  return NextResponse.json({ data, total });
}
