import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { page, limit } = parsePagination(req.nextUrl.searchParams);
  const search = req.nextUrl.searchParams.get("search")?.trim();
  const where = search ? { slug: { contains: search, mode: "insensitive" as const } } : {};

  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({ data, total });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const hasStockValue = body.stockQuantity !== undefined && body.stockQuantity !== null && body.stockQuantity !== "";

  const product = await prisma.$transaction(async (tx) => {
    let inventoryItemId: string | null = null;
    if (hasStockValue) {
      const inventoryItem = await tx.inventoryItem.create({
        data: { nameI18n: body.nameI18n, stock: Math.max(0, Math.floor(Number(body.stockQuantity))) },
      });
      inventoryItemId = inventoryItem.id;
    }

    return tx.product.create({
      data: {
        slug: body.slug,
        nameI18n: body.nameI18n,
        descriptionI18n: body.descriptionI18n ?? {},
        basePrice: body.basePrice,
        modelUrl: body.modelUrl,
        coverImageUrl: body.coverImageUrl || null,
        isActive: body.isActive ?? true,
        inventoryItemId,
      },
    });
  });

  return NextResponse.json(product, { status: 201 });
}
