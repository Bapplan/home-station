/**
 * Code-based TanStack Router setup.
 *
 * Root layout: top nav + <Outlet/>. Each child route renders a placeholder
 * for now — content is filled in by Tasks 18 (home dashboard cards),
 * 19 (projects/wiki/review), and 20 (services history). Routes live in
 * src/routes/*.tsx so they can grow independently.
 */
import {
  Link,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

import HomeRoute from "@/routes/index";
import ProjectsRoute from "@/routes/projects";
import ProjectDetailRoute from "@/routes/project-detail";
import WikiRoute from "@/routes/wiki";
import ReviewRoute from "@/routes/review";
import ServicesRoute from "@/routes/services";
import AgentsRoute from "@/routes/agents";
import SearchRoute from "@/routes/search";
import SettingsRoute from "@/routes/settings";

// ─────────────────────────────────────────────
// Root route — shared nav layout wrapping all pages
// ─────────────────────────────────────────────
const rootRoute = createRootRoute({
  component: function RootLayout() {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <nav className="border-b p-3 flex gap-4 text-sm">
          <Link to="/" className="font-semibold">Anders</Link>
          <Link to="/projects">Projects</Link>
          <Link to="/wiki">Wiki</Link>
          <Link to="/review">Review</Link>
          <Link to="/services">Services</Link>
          <Link to="/agents">Agents</Link>
          <Link to="/search">Search</Link>
          <Link to="/settings" className="ml-auto">Settings</Link>
        </nav>
        <main className="p-6"><Outlet /></main>
      </div>
    );
  },
});

// ─────────────────────────────────────────────
// Child routes — each maps a path to a route component
// ─────────────────────────────────────────────
const childRoutes = [
  createRoute({ getParentRoute: () => rootRoute, path: "/",         component: HomeRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/projects",       component: ProjectsRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/projects/$slug", component: ProjectDetailRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/wiki",     component: WikiRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/review",   component: ReviewRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/services", component: ServicesRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/agents",   component: AgentsRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/search",   component: SearchRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: "/settings", component: SettingsRoute }),
];

const routeTree = rootRoute.addChildren(childRoutes);

// ─────────────────────────────────────────────
// Router instance + type registration
// ─────────────────────────────────────────────
export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

/** AppRouter — drop into App root to activate client-side routing. */
export function AppRouter() {
  return <RouterProvider router={router} />;
}
