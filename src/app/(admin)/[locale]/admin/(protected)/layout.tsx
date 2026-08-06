import type { ReactNode } from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { AdminHeader } from "@/components/layout/admin-header";
import { AdminFooter } from "@/components/layout/admin-footer";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function AdminProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <AdminSidebar />
      {/* pt-14 on the header (mobile only) clears the fixed mobile hamburger (AdminSidebar's
          MobileSidebarOpener) — desktop uses the sidebar's own floating collapse toggle instead. */}
      <SidebarInset className="bg-muted/30">
        <div className="sticky top-0 z-20 pt-14 md:pt-0">
          <AdminHeader />
        </div>
        <div className="flex-1">{children}</div>
        <AdminFooter />
      </SidebarInset>
    </SidebarProvider>
  );
}
