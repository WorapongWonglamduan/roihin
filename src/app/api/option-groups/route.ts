import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { OptionGroupKind } from "@/generated/prisma/enums";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const productId = req.nextUrl.searchParams.get("productId");
  if (!productId) return NextResponse.json({ message: "productId is required" }, { status: 400 });

  const data = await prisma.optionGroup.findMany({
    where: { productId },
    orderBy: { sortOrder: "asc" },
    include: { options: { include: { inventoryItem: true, media: { orderBy: { sortOrder: "asc" } } } } },
  });

  return NextResponse.json({ data });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const kind: OptionGroupKind = body.kind ?? OptionGroupKind.WHOLE_PIECE;

  if (!Object.values(OptionGroupKind).includes(kind)) {
    return NextResponse.json({ message: "Invalid kind" }, { status: 400 });
  }

  // At most one SIZE-kind group per product — enforced here, not at the DB level (see schema
  // comment). A second SIZE group would leave the configurator unable to tell which one
  // determines bead count.
  if (kind === OptionGroupKind.SIZE) {
    const existingSizeGroup = await prisma.optionGroup.count({
      where: { productId: body.productId, kind: OptionGroupKind.SIZE },
    });
    if (existingSizeGroup > 0) {
      return NextResponse.json({ message: "Product already has a size group" }, { status: 400 });
    }
  }

  const group = await prisma.optionGroup.create({
    data: {
      productId: body.productId,
      kind,
      nameI18n: body.nameI18n,
      sortOrder: body.sortOrder ?? 0,
    },
  });

  return NextResponse.json(group, { status: 201 });
}
