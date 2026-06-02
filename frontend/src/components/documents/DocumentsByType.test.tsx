/**
 * DocumentsByType — renders KPI cards from /summary/.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DocumentsByType } from "./DocumentsByType";

vi.mock("@/lib/api/client", () => ({
  api: { get: vi.fn() },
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

describe("DocumentsByType", () => {
  it("renders a card per type from the summary", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      total: 5,
      by_type: [
        { type: "note", count: 3 },
        { type: "pdf", count: 2 },
      ],
      by_project: [],
    });
    renderWithClient(<DocumentsByType />);

    expect(await screen.findByText(/5 documents across 2 types/i)).toBeInTheDocument();
    expect(screen.getByText("note")).toBeInTheDocument();
    expect(screen.getByText("pdf")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("shows empty state when total is zero", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      total: 0,
      by_type: [],
      by_project: [],
    });
    renderWithClient(<DocumentsByType />);
    expect(
      await screen.findByText(/No documents indexed yet/i),
    ).toBeInTheDocument();
  });
});
