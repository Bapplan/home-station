/**
 * Topbar — slim header strip above each page.
 *
 * - Mobile: hamburger trigger that opens the sidebar Sheet drawer.
 * - Desktop: SidebarTrigger collapses the rail to icon-only.
 * - cmd+k hint sits on the right; the palette itself is in CommandPalette.tsx.
 *
 * Page title is derived from the active route's nav label so the same
 * surface labels propagate everywhere.
 */
import { Search } from "lucide-react";
import { useRouterState } from "@tanstack/react-router";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { ALL_NAV_ITEMS } from "./nav-config";

type TopbarProps = {
  /** Called when the user clicks the cmd+k hint button. */
  onOpenPalette: () => void;
};

export function Topbar({ onOpenPalette }: TopbarProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active =
    ALL_NAV_ITEMS.find((item) =>
      item.to === "/" ? pathname === "/" : pathname.startsWith(item.to),
    ) ?? null;

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-1 h-4" />
      <h2 className="text-sm font-medium text-foreground">
        {active?.label ?? "Command Center"}
      </h2>
      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenPalette}
          aria-label="Open command palette"
          className="hidden gap-2 text-xs text-muted-foreground sm:inline-flex"
        >
          <Search className="size-3.5" aria-hidden />
          <span>Search…</span>
          <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono">
            ⌘K
          </kbd>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenPalette}
          aria-label="Open command palette"
          className="sm:hidden"
        >
          <Search className="size-4" aria-hidden />
        </Button>
      </div>
    </header>
  );
}
