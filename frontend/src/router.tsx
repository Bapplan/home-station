/**
 * Code-based TanStack Router setup.
 *
 * Each route is bound to its own const so TS can track paths in the
 * generated Register type — Link components get full autocomplete +
 * type-checked params.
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
// Child routes — each declared as a const so TanStack Router can
// infer the full path map into the Register interface below.
// ─────────────────────────────────────────────
const homeRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/", component: HomeRoute,
});
const projectsRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/projects", component: ProjectsRoute,
});
const projectDetailRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/projects/$slug", component: ProjectDetailRoute,
});
const wikiRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/wiki", component: WikiRoute,
});
const reviewRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/review", component: ReviewRoute,
});
const servicesRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/services", component: ServicesRoute,
});
const agentsRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/agents", component: AgentsRoute,
});
const searchRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/search", component: SearchRoute,
});
const settingsRoute = createRoute({
  getParentRoute: () => rootRoute, path: "/settings", component: SettingsRoute,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  projectsRoute,
  projectDetailRoute,
  wikiRoute,
  reviewRoute,
  servicesRoute,
  agentsRoute,
  searchRoute,
  settingsRoute,
]);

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
