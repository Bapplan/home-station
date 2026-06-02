/**
 * SidebarFooter — theme toggle + user menu per Q11.
 *
 * The user menu is a stub while edge auth (Cloudflare Access / Tailscale)
 * + DRF session login are still single-user / dev mode. Once auth ships
 * properly it surfaces the real user info here.
 */
import { Moon, Sun, User } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarFooter as ShadSidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function SidebarFooter() {
  return (
    <ShadSidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <ThemeToggle />
        </SidebarMenuItem>
        <SidebarMenuItem>
          <UserMenu />
        </SidebarMenuItem>
      </SidebarMenu>
    </ShadSidebarFooter>
  );
}

// ─────────────────────────────────────────────
// Theme toggle — light ↔ dark, hydration-safe
// ─────────────────────────────────────────────
function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = mounted ? resolvedTheme === "dark" : true;
  const next = isDark ? "light" : "dark";

  return (
    <SidebarMenuButton
      onClick={() => setTheme(next)}
      tooltip={isDark ? "Switch to light" : "Switch to dark"}
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun className="size-4" aria-hidden />
      ) : (
        <Moon className="size-4" aria-hidden />
      )}
      <span>{isDark ? "Light" : "Dark"}</span>
    </SidebarMenuButton>
  );
}

// ─────────────────────────────────────────────
// User menu — stub today, real auth surfaces here later
// ─────────────────────────────────────────────
function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton tooltip="Account" />}>
        <User className="size-4" aria-hidden />
        <span>Anders</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel>Signed in</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          render={
            <a href="/admin/" target="_blank" rel="noreferrer">
              Django admin
            </a>
          }
        />
        <DropdownMenuItem disabled>Sign out (edge auth)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
