import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OptionGroupKind, ProductMediaKind } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  // Photos/models picked on the option's create dialog itself (see usePendingMedia) already went
  // through POST /api/media/upload and just need linking to the new option — filtered/validated
  // here the same way POST /api/products does for its own pending media.
  const pendingMedia: {
    kind: ProductMediaKind;
    url: string;
    isPrimary: boolean;
    sortOrder: number;
  }[] = Array.isArray(body.media)
    ? body.media.filter(
        (
          item: unknown,
        ): item is {
          kind: ProductMediaKind;
          url: string;
          isPrimary: boolean;
          sortOrder: number;
        } =>
          typeof item === "object" &&
          item !== null &&
          Object.values(ProductMediaKind).includes(
            (item as { kind?: unknown }).kind as ProductMediaKind,
          ) &&
          typeof (item as { url?: unknown }).url === "string" &&
          (item as { url: string }).url.length > 0,
      )
    : [];

  const group = await prisma.optionGroup.findUnique({
    where: { id: body.optionGroupId },
    include: { product: true },
  });
  if (!group) {
    return NextResponse.json(
      { message: "Option group not found" },
      { status: 400 },
    );
  }

  // BEAD_CATALOG/WHOLE_PIECE options represent real physical materials and get their own
  // InventoryItem tracked; SIZE options are a wrist-size preset, not a material, so they stay
  // exempt. Stock always starts at 0 here — same as POST /api/products — admins set the real
  // starting count via Inventory's ledger-tracked adjust flow, never through this form.
  const requiresStock = group.kind !== OptionGroupKind.SIZE;

  const option = await prisma.$transaction(async (tx) => {
    let inventoryItemId: string | null = null;
    if (requiresStock) {
      const inventoryItem = await tx.inventoryItem.create({
        data: { nameI18n: body.labelI18n, stock: 0 },
      });
      inventoryItemId = inventoryItem.id;
    }

    // Once a product gains its first material-bearing option, stock moves to being tracked
    // per-option instead — drop the product's own InventoryItem (created mandatorily at product
    // creation, before any options existed) so it isn't double-counted alongside the option's.
    if (requiresStock && group.product.inventoryItemId) {
      await tx.product.update({
        where: { id: group.product.id },
        data: { inventoryItemId: null },
      });
      await tx.inventoryItem.delete({
        where: { id: group.product.inventoryItemId },
      });
    }

    const created = await tx.option.create({
      data: {
        optionGroupId: body.optionGroupId,
        labelI18n: body.labelI18n,
        priceDelta: body.priceDelta ?? 0,
        meshRef: body.meshRef || null,
        beadCount: body.beadCount ?? null,
        inventoryItemId,
      },
    });

    if (pendingMedia.length > 0) {
      await tx.optionMedia.createMany({
        data: pendingMedia.map((item) => ({
          optionId: created.id,
          kind: item.kind,
          url: item.url,
          isPrimary: item.isPrimary,
          sortOrder: item.sortOrder,
        })),
      });
    }

    return created;
  });

  return NextResponse.json(option, { status: 201 });
}
