import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { accumulateInventoryDemand, findStockShortages } from "@/lib/inventory/stock";
import type { ProductCustomization } from "@/lib/customization/types";

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = await req.json();
  const customization = (body.customization ?? {}) as Partial<ProductCustomization>;
  const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1));

  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: { optionGroups: { include: { options: true } } },
  });

  if (!product) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const optionsById = new Map(product.optionGroups.flatMap((group) => group.options).map((option) => [option.id, option]));

  const selected = [];
  if (customization.sizeOptionId) {
    const option = optionsById.get(customization.sizeOptionId);
    if (option) selected.push(option);
  }
  for (const optionId of Object.values(customization.wholePiece ?? {})) {
    const option = optionsById.get(optionId);
    if (option) selected.push(option);
  }
  for (const optionId of customization.beads ?? []) {
    const option = optionsById.get(optionId);
    if (option) selected.push(option);
  }

  const demand = new Map<string, number>();
  accumulateInventoryDemand(demand, [...selected, { inventoryItemId: product.inventoryItemId }], quantity);

  const shortages = await findStockShortages(demand);

  return NextResponse.json({ ok: shortages.length === 0, shortages });
}
