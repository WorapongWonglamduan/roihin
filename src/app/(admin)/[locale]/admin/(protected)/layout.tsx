import type { ReactNode } from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function AdminProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <AdminSidebar />
      {/* pt-14 clears the fixed mobile hamburger (AdminSidebar's MobileSidebarOpener) — desktop
          uses the sidebar's own floating collapse toggle instead, so no reserved header bar. */}
      <SidebarInset className="bg-muted/30 pt-14 md:pt-0">{children}</SidebarInset>
    </SidebarProvider>
  );
}
