import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";
import { PRODUCT_TYPE } from "@/constants/product-types";
import { ProductMediaKind } from "@/generated/prisma/enums";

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

  // Photos/models picked on the create form itself (see usePendingMedia) already went
  // through POST /api/media/upload and just need linking to the new product — filtered/validated
  // here rather than trusted blindly since it's client-submitted JSON, same bar as kind/url are
  // held to in POST /api/products/[id]/media.
  const pendingMedia: { kind: ProductMediaKind; url: string; isPrimary: boolean; sortOrder: number }[] =
    Array.isArray(body.media)
      ? body.media.filter(
          (item: unknown): item is { kind: ProductMediaKind; url: string; isPrimary: boolean; sortOrder: number } =>
            typeof item === "object" &&
            item !== null &&
            Object.values(ProductMediaKind).includes((item as { kind?: unknown }).kind as ProductMediaKind) &&
            typeof (item as { url?: unknown }).url === "string" &&
            (item as { url: string }).url.length > 0,
        )
      : [];

  // Option groups are added afterward via the manage dialog (they need a real productId to
  // attach to) — create only ever writes the base fields + its own InventoryItem + any pending
  // media. Stock always starts at 0 — admins set the real starting count via Inventory's
  // ledger-tracked adjust flow, never through this form.
  const product = await prisma.$transaction(async (tx) => {
    const inventoryItem = await tx.inventoryItem.create({
      data: { nameI18n: body.nameI18n, stock: 0 },
    });

    const created = await tx.product.create({
      data: {
        slug: body.slug,
        nameI18n: body.nameI18n,
        descriptionI18n: body.descriptionI18n ?? {},
        basePrice: body.basePrice,
        type: body.type ?? PRODUCT_TYPE.SIMPLE,
        requiresModel: body.requiresModel ?? true,
        isActive: body.isActive ?? true,
        inventoryItemId: inventoryItem.id,
      },
    });

    if (pendingMedia.length > 0) {
      await tx.productMedia.createMany({
        data: pendingMedia.map((item) => ({
          productId: created.id,
          kind: item.kind,
          url: item.url,
          isPrimary: item.isPrimary,
          sortOrder: item.sortOrder,
        })),
      });
    }

    return created;
  });

  return NextResponse.json(product, { status: 201 });
}
