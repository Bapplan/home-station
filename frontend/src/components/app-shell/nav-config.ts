/**
 * Sidebar nav config — single source for routes + grouping.
 *
 * Groups match redesign-spec Q7: WORKSPACE / ORCHESTRATION / OBSERVE,
 * with Settings hanging off the bottom outside the groups.
 *
 * `palette` items also feed the command palette's route list (Q10), so
 * adding a route here exposes it everywhere automatically.
 */
import {
  Activity,
  Box,
  Boxes,
  Bot,
  Cpu,
  FileText,
  Home,
  Inbox,
  Network,
  Search,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  /** Route path; passed to <Link to={...}>. */
  to: string;
  /** Display label. */
  label: string;
  /** lucide icon. */
  icon: LucideIcon;
  /** Optional fuzzy-search keywords (palette). */
  keywords?: string[];
};

export type NavGroup = {
  /** All-caps group header. */
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { to: "/",           label: "Home",      icon: Home,    keywords: ["dashboard", "overview"] },
      { to: "/projects",   label: "Projects",  icon: Boxes },
      { to: "/wiki",       label: "Wiki",      icon: FileText, keywords: ["knowledge", "vault", "memory"] },
      { to: "/documents",  label: "Documents", icon: Inbox },
    ],
  },
  {
    label: "Orchestration",
    items: [
      { to: "/hermes",     label: "Hermes",    icon: Sparkles, keywords: ["coordinator", "agent"] },
      { to: "/agents",     label: "Agents",    icon: Bot },
      { to: "/review",     label: "Review",    icon: Activity, keywords: ["queue", "inbox"] },
    ],
  },
  {
    label: "Observe",
    items: [
      { to: "/services",   label: "Services",  icon: Network,  keywords: ["health", "uptime"] },
      { to: "/models",     label: "Models",    icon: Cpu,      keywords: ["usage", "cost", "openai", "anthropic"] },
      { to: "/search",     label: "Search",    icon: Search },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  to: "/settings",
  label: "Settings",
  icon: Settings,
};

export const ALL_NAV_ITEMS: NavItem[] = [
  ...NAV_GROUPS.flatMap((g) => g.items),
  SETTINGS_ITEM,
];

export { Box };
