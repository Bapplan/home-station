/**
 * Code-based TanStack Router setup.
 *
 * Each route is bound to its own const so TS can track paths in the
 * generated Register type — Link components get full autocomplete +
 * type-checked params.
 *
 * Layout: every page renders inside <AppShell /> via the root route.
 * Error boundaries (D6) live at the root and per-route level; card-level
 * boundaries are added inside individual pages.
 */
import {
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell/AppShell";
import {
  RootErrorScreen,
  RouteErrorScreen,
} from "@/components/app-shell/ErrorBoundaries";

import HomeRoute from "@/routes/index";
import ProjectsRoute from "@/routes/projects";
import ProjectDetailRoute from "@/routes/project-detail";
import WikiRoute from "@/routes/wiki";
import DocumentsRoute from "@/routes/documents";
import HermesRoute from "@/routes/hermes";
import ReviewRoute from "@/routes/review";
import ServicesRoute from "@/routes/services";
import ModelsRoute from "@/routes/models";
import AgentsRoute from "@/routes/agents";
import SearchRoute from "@/routes/search";
import SettingsRoute from "@/routes/settings";

// ─────────────────────────────────────────────
// Root route — AppShell wraps every page; root-level error fallback.
// ─────────────────────────────────────────────
const rootRoute = createRootRoute({
  component: AppShell,
  errorComponent: RootErrorScreen,
});

// ─────────────────────────────────────────────
// Child routes — each declared as a const so TanStack Router can
// infer the full path map into the Register interface below. Each
// route gets the per-route error fallback so a single page failure
// keeps the shell visible.
// ─────────────────────────────────────────────
const childRoute = <T extends object>(opts: T) =>
  ({ errorComponent: RouteErrorScreen, ...opts }) as T & {
    errorComponent: typeof RouteErrorScreen;
  };

const homeRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: HomeRoute,
  }),
);
const projectsRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/projects",
    component: ProjectsRoute,
  }),
);
const projectDetailRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/projects/$slug",
    component: ProjectDetailRoute,
  }),
);
const wikiRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/wiki",
    component: WikiRoute,
  }),
);
const documentsRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/documents",
    component: DocumentsRoute,
  }),
);
const hermesRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/hermes",
    component: HermesRoute,
  }),
);
const reviewRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/review",
    component: ReviewRoute,
  }),
);
const servicesRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/services",
    component: ServicesRoute,
  }),
);
const modelsRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/models",
    component: ModelsRoute,
  }),
);
const agentsRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/agents",
    component: AgentsRoute,
  }),
);
const searchRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/search",
    component: SearchRoute,
  }),
);
const settingsRoute = createRoute(
  childRoute({
    getParentRoute: () => rootRoute,
    path: "/settings",
    component: SettingsRoute,
  }),
);

const routeTree = rootRoute.addChildren([
  homeRoute,
  projectsRoute,
  projectDetailRoute,
  wikiRoute,
  documentsRoute,
  hermesRoute,
  reviewRoute,
  servicesRoute,
  modelsRoute,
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
