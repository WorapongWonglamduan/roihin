import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductMediaKind } from "@/generated/prisma/enums";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { createOptionMedia } from "@/lib/options/media";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const data = await prisma.optionMedia.findMany({
    where: { optionId: id },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({ data });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  if (!Object.values(ProductMediaKind).includes(body.kind)) {
    return NextResponse.json(
      { message: "Invalid media kind" },
      { status: 400 },
    );
  }
  if (!body.url) {
    return NextResponse.json({ message: "url is required" }, { status: 400 });
  }

  const media = await prisma.$transaction((tx) =>
    createOptionMedia(tx, id, body.kind, body.url),
  );

  return NextResponse.json(media, { status: 201 });
}
