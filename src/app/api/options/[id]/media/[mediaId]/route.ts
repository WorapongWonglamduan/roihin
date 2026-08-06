import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import {
  deleteOptionMediaAndPromoteNext,
  setPrimaryOptionMedia,
} from "@/lib/options/media";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; mediaId: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id, mediaId } = await params;
  const body = await req.json();
  if (body.isPrimary !== true) {
    return NextResponse.json(
      { message: "Only isPrimary: true is supported" },
      { status: 400 },
    );
  }

  const existing = await prisma.optionMedia.findFirst({
    where: { id: mediaId, optionId: id },
  });
  if (!existing)
    return NextResponse.json({ message: "Not found" }, { status: 404 });

  await prisma.$transaction((tx) =>
    setPrimaryOptionMedia(tx, id, mediaId, existing.kind),
  );

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; mediaId: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id, mediaId } = await params;
  const existing = await prisma.optionMedia.findFirst({
    where: { id: mediaId, optionId: id },
  });
  if (!existing) return NextResponse.json({ success: true });

  await prisma.$transaction((tx) =>
    deleteOptionMediaAndPromoteNext(tx, id, mediaId),
  );

  return NextResponse.json({ success: true });
}
