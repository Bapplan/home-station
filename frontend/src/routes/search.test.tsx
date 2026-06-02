/**
 * SearchRoute — empty + grouped + no-match smoke tests.
 *
 * We mock the api client so the request is deterministic, and we mock
 * @tanstack/react-router's <Link> with a plain anchor so the route
 * renders without a router context (this page doesn't otherwise depend
 * on routing behavior — just on the Link's href).
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/lib/api/client", () => ({
  api: { get: vi.fn() },
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...rest }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

import { api } from "@/lib/api/client";
import SearchRoute from "./search";

beforeEach(() => {
  vi.clearAllMocks();
  // Reset URL so the initialQueryFromUrl helper sees a clean ?q=
  window.history.replaceState({}, "", "/");
});

function renderWithClient(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("SearchRoute", () => {
  it("renders the empty state until 2 chars typed", async () => {
    renderWithClient(<SearchRoute />);
    expect(await screen.findByText(/Type to search/i)).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("groups results by type after a query", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        type: "project",
        id: "p1",
        title: "C-App",
        slug: "c-app",
        url: "/projects/c-app",
        rank: 0.9,
      },
      {
        type: "knowledge_page",
        id: "k1",
        title: "QRIS notes",
        path: "notes/qris.md",
        url: "/wiki",
        rank: 0.4,
      },
    ]);

    renderWithClient(<SearchRoute />);
    fireEvent.change(screen.getByPlaceholderText(/Type at least 2/i), {
      target: { value: "geofence" },
    });

    expect(await screen.findByText("Projects")).toBeInTheDocument();
    expect(screen.getByText("Wiki pages")).toBeInTheDocument();
    expect(screen.getByText("C-App")).toBeInTheDocument();
    expect(screen.getByText("QRIS notes")).toBeInTheDocument();
  });

  it("renders no-match state when the backend returns []", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([]);
    renderWithClient(<SearchRoute />);
    fireEvent.change(screen.getByPlaceholderText(/Type at least 2/i), {
      target: { value: "xyzzy" },
    });
    await waitFor(() => {
      expect(screen.getByText(/No matches/i)).toBeInTheDocument();
    });
  });
});
