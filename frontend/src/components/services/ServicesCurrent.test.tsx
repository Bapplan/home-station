/**
 * ServicesCurrent — renders services + maps current_status to badge tone.
 *
 * Uses a TanStack Query test client + a mocked api.get so the component
 * sees deterministic data without touching the network.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ServicesCurrent } from "./ServicesCurrent";

// services.ts imports `api` from "./client" (the same module @/lib/api re-exports).
// Mocking the underlying module catches both paths.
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

describe("ServicesCurrent", () => {
  it("lists services with status-derived tone", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: "1",
        slug: "pg",
        name: "Postgres",
        service_type: "database",
        current_status: "ok",
        url: "",
        last_checked_at: new Date().toISOString(),
        metadata: {},
      },
      {
        id: "2",
        slug: "redis",
        name: "Redis",
        service_type: "database",
        current_status: "down",
        url: "",
        last_checked_at: new Date().toISOString(),
        metadata: {},
      },
    ]);

    renderWithClient(<ServicesCurrent />);

    expect(await screen.findByText("Postgres")).toBeInTheDocument();
    expect(screen.getByText("Redis")).toBeInTheDocument();

    // Tones surface in data-tone attrs on the chip wrapper.
    const okChip = screen.getAllByText("ok")[0].closest("[data-tone]");
    const downChip = screen.getAllByText("down")[0].closest("[data-tone]");
    expect(okChip).toHaveAttribute("data-tone", "ok");
    expect(downChip).toHaveAttribute("data-tone", "down");
  });

  it("shows the empty state when no services exist", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([]);
    renderWithClient(<ServicesCurrent />);
    expect(
      await screen.findByText(/No services tracked yet/i),
    ).toBeInTheDocument();
  });
});
