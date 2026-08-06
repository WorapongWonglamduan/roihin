import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { OrderStatus, OptionGroupKind } from "@/generated/prisma/enums";
import { calculatePrice } from "@/lib/pricing/calculate-price";
import { shippingAddressSchema } from "@/components/pages/checkout/config";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";
import type { ProductCustomization } from "@/lib/customization/types";
import { accumulateInventoryDemand, findStockShortages, StockConflictError } from "@/lib/inventory/stock";

interface OrderItemInput {
  productId: string;
  customization?: Partial<ProductCustomization>;
  snapshotUrl?: string;
  quantity: number;
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.ORDERS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { page, limit } = parsePagination(req.nextUrl.searchParams);
  const status = req.nextUrl.searchParams.get("status");
  const search = req.nextUrl.searchParams.get("search")?.trim();

  const where: Prisma.OrderWhereInput = {
    ...(status ? { status: status as OrderStatus } : {}),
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
      include: { customer: true, items: true },
    }),
    prisma.order.count({ where }),
  ]);

  return NextResponse.json({ data, total });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.principal !== "customer") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const items = body.items as OrderItemInput[] | undefined;

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ message: "No items" }, { status: 400 });
  }

  const addressResult = shippingAddressSchema.safeParse(body.shippingAddress);
  if (!addressResult.success) {
    return NextResponse.json({ message: "Invalid shipping address" }, { status: 400 });
  }

  const preparedItems: {
    productId: string;
    customization: Prisma.InputJsonValue;
    snapshotUrl?: string;
    unitPrice: number;
    quantity: number;
  }[] = [];

  const demand = new Map<string, number>();

  // Never trust client-submitted prices — recompute each line from the product/option data
  // that's actually in the database right now.
  for (const item of items) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, isActive: true },
      include: { optionGroups: { include: { options: true } } },
    });

    if (!product) {
      return NextResponse.json({ message: `Product ${item.productId} not found` }, { status: 400 });
    }

    const sizeGroup = product.optionGroups.find((group) => group.kind === OptionGroupKind.SIZE);
    const wholePieceGroupsById = new Map(
      product.optionGroups.filter((group) => group.kind === OptionGroupKind.WHOLE_PIECE).map((group) => [group.id, group]),
    );
    const beadPoolById = new Map(
      product.optionGroups
        .filter((group) => group.kind === OptionGroupKind.BEAD_CATALOG)
        .flatMap((group) => group.options)
        .map((option) => [option.id, option]),
    );

    const selectedForPricing = [];

    // --- size: determines expected bead count ---
    const customization = item.customization ?? {};
    let expectedBeadCount = 0;
    if (sizeGroup) {
      const sizeOption = sizeGroup.options.find((option) => option.id === customization.sizeOptionId);
      if (!sizeOption || sizeOption.beadCount == null) {
        return NextResponse.json({ message: "Invalid size selection" }, { status: 400 });
      }
      expectedBeadCount = sizeOption.beadCount;
      selectedForPricing.push(sizeOption);
    } else if (customization.sizeOptionId) {
      return NextResponse.json({ message: "This product has no size options" }, { status: 400 });
    }

    // --- whole-piece (e.g. cord): one option per WHOLE_PIECE group, same membership check as
    // before, just scoped so it can't be satisfied by a SIZE/BEAD_CATALOG group's option ---
    for (const [groupId, optionId] of Object.entries(customization.wholePiece ?? {})) {
      const group = wholePieceGroupsById.get(groupId);
      const option = group?.options.find((candidate) => candidate.id === optionId);
      if (!option) {
        return NextResponse.json({ message: "Invalid option selection" }, { status: 400 });
      }
      selectedForPricing.push(option);
    }

    // --- beads: free per-position assignment from the flat BEAD_CATALOG pool ---
    const beads = customization.beads ?? [];
    if (beads.length !== expectedBeadCount) {
      return NextResponse.json({ message: "Bead count does not match the selected size" }, { status: 400 });
    }
    for (const beadOptionId of beads) {
      const beadOption = beadPoolById.get(beadOptionId);
      if (!beadOption) {
        return NextResponse.json({ message: "Invalid bead selection" }, { status: 400 });
      }
      selectedForPricing.push(beadOption);
    }

    const unitPrice = calculatePrice(
      Number(product.basePrice),
      selectedForPricing.map((option) => ({ priceDelta: Number(option.priceDelta) })),
    );

    const preparedCustomization: ProductCustomization = {
      sizeOptionId: customization.sizeOptionId ?? null,
      wholePiece: customization.wholePiece ?? {},
      beads,
    };

    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
    accumulateInventoryDemand(demand, [...selectedForPricing, { inventoryItemId: product.inventoryItemId }], quantity);

    preparedItems.push({
      productId: product.id,
      customization: preparedCustomization as unknown as Prisma.InputJsonValue,
      snapshotUrl: item.snapshotUrl,
      unitPrice,
      quantity,
    });
  }

  const totalPrice = preparedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  try {
    const order = await prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          customerId: session.user.id,
          status: "pending_payment",
          totalPrice,
          shippingAddress: addressResult.data as Prisma.InputJsonValue,
          items: { create: preparedItems },
        },
      });

      for (const [inventoryItemId, needed] of demand) {
        const result = await tx.inventoryItem.updateMany({
          where: { id: inventoryItemId, stock: { gte: needed } },
          data: { stock: { decrement: needed } },
        });
        if (result.count === 0) {
          throw new StockConflictError();
        }

        // One more read for the post-decrement value — updateMany (needed for the guarded
        // WHERE stock >= needed check) doesn't return the updated row itself.
        const updated = await tx.inventoryItem.findUniqueOrThrow({ where: { id: inventoryItemId } });
        await tx.stockMovement.create({
          data: {
            inventoryItemId,
            type: "order",
            delta: -needed,
            quantityBefore: updated.stock + needed,
            quantityAfter: updated.stock,
            orderId: createdOrder.id,
          },
        });
      }

      return createdOrder;
    });

    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof StockConflictError) {
      const shortages = await findStockShortages(demand);
      return NextResponse.json(
        { message: "Some materials are out of stock. Please review your cart.", shortages },
        { status: 409 },
      );
    }
    throw err;
  }
}
