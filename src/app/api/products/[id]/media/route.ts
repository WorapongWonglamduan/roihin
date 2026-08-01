import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductMediaKind } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const data = await prisma.productMedia.findMany({
    where: { productId: id },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({ data });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  if (!Object.values(ProductMediaKind).includes(body.kind)) {
    return NextResponse.json({ message: "Invalid media kind" }, { status: 400 });
  }
  if (!body.url) {
    return NextResponse.json({ message: "url is required" }, { status: 400 });
  }

  const last = await prisma.productMedia.findFirst({
    where: { productId: id, kind: body.kind },
    orderBy: { sortOrder: "desc" },
  });

  const media = await prisma.productMedia.create({
    data: { productId: id, kind: body.kind, url: body.url, sortOrder: (last?.sortOrder ?? -1) + 1 },
  });

  return NextResponse.json(media, { status: 201 });
}
