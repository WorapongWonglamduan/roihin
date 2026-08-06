import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { parsePagination } from "@/lib/pagination";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PROMOTIONS_VIEW)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { page, limit } = parsePagination(req.nextUrl.searchParams);
  const search = req.nextUrl.searchParams.get("search")?.trim();

  const where: Prisma.PromotionWhereInput = search ? { code: { contains: search, mode: "insensitive" } } : {};

  const [data, total] = await Promise.all([
    prisma.promotion.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.promotion.count({ where }),
  ]);

  return NextResponse.json({ data, total });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PROMOTIONS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const promotion = await prisma.promotion.create({
    data: {
      code: body.code,
      description: body.description || null,
      discountType: body.discountType,
      discountValue: Number(body.discountValue) || 0,
      isActive: body.isActive ?? true,
      startsAt: body.startsAt ? new Date(body.startsAt) : null,
      endsAt: body.endsAt ? new Date(body.endsAt) : null,
    },
  });

  return NextResponse.json(promotion, { status: 201 });
}
