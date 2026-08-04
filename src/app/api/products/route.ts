import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductMediaKind } from "@/generated/prisma/enums";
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
  if (!hasStockValue || Number(body.stockQuantity) < 0) {
    return NextResponse.json({ message: "This product requires a stock quantity." }, { status: 400 });
  }

  const product = await prisma.$transaction(async (tx) => {
    const inventoryItem = await tx.inventoryItem.create({
      data: { nameI18n: body.nameI18n, stock: Math.max(0, Math.floor(Number(body.stockQuantity))) },
    });
    const inventoryItemId = inventoryItem.id;

    const created = await tx.product.create({
      data: {
        slug: body.slug,
        nameI18n: body.nameI18n,
        descriptionI18n: body.descriptionI18n ?? {},
        basePrice: body.basePrice,
        requiresModel: body.requiresModel ?? true,
        isActive: body.isActive ?? true,
        inventoryItemId,
      },
    });

    // Images/models picked on the Add page before this product existed (see
    // useLocalProductMedia) — re-derive isPrimary here rather than trusting the client outright:
    // keep only the first client-flagged primary per kind, force the rest false, so a client bug
    // can never leave a product with two primaries of the same kind.
    const pendingMedia: { kind: ProductMediaKind; url: string; isPrimary: boolean }[] = Array.isArray(body.media)
      ? body.media
      : [];
    const primaryClaimedForKind = new Set<ProductMediaKind>();
    if (pendingMedia.length > 0) {
      await tx.productMedia.createMany({
        data: pendingMedia.map((item, index) => {
          const isPrimary = Boolean(item.isPrimary) && !primaryClaimedForKind.has(item.kind);
          if (isPrimary) primaryClaimedForKind.add(item.kind);
          return { productId: created.id, kind: item.kind, url: item.url, isPrimary, sortOrder: index };
        }),
      });
    }

    return created;
  });

  return NextResponse.json(product, { status: 201 });
}
