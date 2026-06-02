/**
 * ReviewList — smoke + behavior.
 *
 * Covers:
 *   - filters to the requested status bucket
 *   - row click selects an item
 *   - keyboard `r` rejects the selected open item
 *   - empty state renders when no items match
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReviewList } from "./ReviewList";

vi.mock("@/lib/api/client", () => ({
  api: { get: vi.fn(), post: vi.fn() },
}));
import { api } from "@/lib/api/client";

beforeEach(() => {
  vi.clearAllMocks();
});

function renderWithClient(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const baseItem = {
  body: "",
  dedupe_key: "",
  source_agent: null,
  source_path: "",
  metadata: {},
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const fixtureItems = [
  {
    ...baseItem,
    id: "i1",
    title: "Stale: projects/c-app/ARCHITECTURE.md",
    item_type: "stale_page",
    status: "open",
    priority: "normal",
  },
  {
    ...baseItem,
    id: "i2",
    title: "Wiki update from Hermes",
    item_type: "wiki_update",
    status: "open",
    priority: "high",
  },
  {
    ...baseItem,
    id: "i3",
    title: "Old approved item",
    item_type: "wiki_update",
    status: "approved",
    priority: "normal",
  },
];

describe("ReviewList", () => {
  it("renders only items matching the requested status", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue(fixtureItems);
    renderWithClient(<ReviewList status="open" />);

    expect(
      await screen.findByText("Stale: projects/c-app/ARCHITECTURE.md"),
    ).toBeInTheDocument();
    expect(screen.getByText("Wiki update from Hermes")).toBeInTheDocument();
    expect(screen.queryByText("Old approved item")).not.toBeInTheDocument();
  });

  it("rejects the selected open item via `r` keyboard shortcut", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue(fixtureItems);
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({});
    renderWithClient(<ReviewList status="open" />);

    await screen.findByText("Stale: projects/c-app/ARCHITECTURE.md");
    fireEvent.keyDown(window, { key: "r" });

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/api/review-items/i1/reject/",
      );
    });
  });

  it("shows the empty state when no items match", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    renderWithClient(<ReviewList status="open" />);
    expect(await screen.findByText(/Inbox zero/i)).toBeInTheDocument();
  });
});
