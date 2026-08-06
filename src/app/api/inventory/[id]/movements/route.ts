import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.INVENTORY_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { page, limit } = parsePagination(req.nextUrl.searchParams);

  const [data, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where: { inventoryItemId: id },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { createdBy: { select: { name: true } } },
    }),
    prisma.stockMovement.count({ where: { inventoryItemId: id } }),
  ]);

  return NextResponse.json({ data, total });
}
