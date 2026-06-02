/**
 * AppShell — top-level layout used by the root route.
 *
 * Composes:
 *  - Theme already mounted in main.tsx
 *  - SidebarProvider + Sidebar (collapses to Sheet drawer at < lg)
 *  - Topbar with cmd+k trigger
 *  - CommandPalette overlay
 *  - Sonner toaster for liveness signals (Q14)
 *  - <Outlet /> slot for the active route
 */
import { Outlet, Link } from "@tanstack/react-router";
import {
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { Sparkles } from "lucide-react";
import { SidebarNav } from "./SidebarNav";
import { SidebarFooter } from "./SidebarFooter";
import { Topbar } from "./Topbar";
import { CommandPalette, usePaletteController } from "./CommandPalette";
import { LivenessToasts } from "./LivenessToasts";

export function AppShell() {
  const palette = usePaletteController();

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                tooltip="Command Center"
                render={<Link to="/" />}
              >
                <Sparkles className="size-4" aria-hidden />
                <span className="font-semibold">Command Center</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarNav />
        <SidebarFooter />
      </Sidebar>

      <SidebarInset>
        <Topbar onOpenPalette={() => palette.setOpen(true)} />
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>

      <CommandPalette open={palette.open} onOpenChange={palette.setOpen} />
      <LivenessToasts />
      <Toaster richColors position="bottom-right" />
    </SidebarProvider>
  );
}
