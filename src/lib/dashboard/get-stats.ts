import { prisma } from "@/lib/prisma";
import { OrderStatus } from "@/generated/prisma/enums";
import { LOW_STOCK_THRESHOLD } from "@/constants/inventory";

export interface DashboardStats {
  todayOrderCount: number;
  todayRevenue: number;
  pendingOrderCount: number;
  lowStockCount: number;
  recentOrders: {
    id: string;
    status: string;
    totalPrice: string;
    createdAt: Date;
    customer: { name: string | null; email: string | null };
  }[];
}

const PENDING_STATUSES: OrderStatus[] = [OrderStatus.pending_payment, OrderStatus.pending_review];

// Kept out of the page component, mirroring lib/pricing/calculate-price.ts's "single function,
// not ad-hoc queries scattered across components" convention.
export async function getDashboardStats(): Promise<DashboardStats> {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [todayOrders, pendingOrderCount, stockLevels, recentOrders] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: startOfToday }, status: { not: OrderStatus.cancelled } },
      select: { totalPrice: true },
    }),
    prisma.order.count({ where: { status: { in: PENDING_STATUSES } } }),
    // Per-item threshold can't be expressed as a plain `where` (comparing one column against
    // another column's value with a fallback) — fine to filter in JS at this shop's scale.
    prisma.inventoryItem.findMany({ select: { stock: true, lowStockThreshold: true } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { customer: true },
    }),
  ]);

  return {
    todayOrderCount: todayOrders.length,
    todayRevenue: todayOrders.reduce((sum, order) => sum + Number(order.totalPrice), 0),
    pendingOrderCount,
    lowStockCount: stockLevels.filter((item) => item.stock < (item.lowStockThreshold ?? LOW_STOCK_THRESHOLD)).length,
    // Consumed directly server-side (not over JSON like the API routes, which serialize Decimal
    // to string implicitly) — convert explicitly so recentOrders matches DashboardStats' shape.
    recentOrders: recentOrders.map((order) => ({ ...order, totalPrice: order.totalPrice.toString() })),
  };
}
