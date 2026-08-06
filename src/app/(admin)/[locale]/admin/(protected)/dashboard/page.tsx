import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getDashboardStats } from "@/lib/dashboard/get-stats";
import { DashboardPage } from "@/components/pages/dashboard";

export default async function AdminDashboardPage() {
  const [session, stats] = await Promise.all([getServerSession(authOptions), getDashboardStats()]);

  return <DashboardPage session={session} stats={stats} />;
}
