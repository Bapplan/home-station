/**
 * ModelsCost — renders KPIs from the summary endpoint.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ModelsCost } from "./ModelsCost";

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

describe("ModelsCost", () => {
  it("renders total cost + tokens from the summary", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      window_days: 30,
      total_usd: "12.34",
      total_input_tokens: 1500,
      total_output_tokens: 750,
      by_provider: [],
      by_model: [],
      daily: [],
    });
    renderWithClient(<ModelsCost />);

    expect(await screen.findByText("$12.34")).toBeInTheDocument();
    expect(screen.getByText("1,500")).toBeInTheDocument();
    expect(screen.getByText("750")).toBeInTheDocument();
  });
});
