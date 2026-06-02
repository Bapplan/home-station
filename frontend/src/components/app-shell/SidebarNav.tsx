/**
 * SidebarNav — left rail nav with 3 groups per Q7.
 *
 * Each group renders as a shadcn SidebarGroup; each item as a Link
 * wrapped in SidebarMenuButton. Active state comes from TanStack
 * Router's matchRoute.
 */
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Link, useRouterState } from "@tanstack/react-router";
import { NAV_GROUPS, SETTINGS_ITEM, type NavItem } from "./nav-config";

export function SidebarNav() {
  return (
    <SidebarContent>
      {NAV_GROUPS.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => (
                <NavLink key={item.to} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}

      <SidebarGroup className="mt-auto">
        <SidebarGroupContent>
          <SidebarMenu>
            <NavLink item={SETTINGS_ITEM} />
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
  );
}

// ─────────────────────────────────────────────
// Single item — pulls active state from the router
// ─────────────────────────────────────────────
function NavLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive =
    item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        tooltip={item.label}
        render={<Link to={item.to} />}
      >
        <Icon className="size-4" aria-hidden />
        <span>{item.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
