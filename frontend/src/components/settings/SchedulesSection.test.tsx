/**
 * SchedulesSection — list rows + PATCH on Save click.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SchedulesSection } from "./SchedulesSection";

vi.mock("@/lib/api/client", () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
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

const fixture = {
  results: [
    {
      name: "knowledge.index_every_15m",
      func: "apps.knowledge.tasks.run_index_vault",
      schedule_type: "I",
      minutes: 15,
      repeats: -1,
      next_run: new Date(Date.now() + 60_000).toISOString(),
    },
  ],
};

describe("SchedulesSection", () => {
  it("renders one row per schedule", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(fixture);
    renderWithClient(<SchedulesSection />);
    expect(
      await screen.findByText("knowledge.index_every_15m"),
    ).toBeInTheDocument();
    expect(screen.getByText("apps.knowledge.tasks.run_index_vault")).toBeInTheDocument();
  });

  it("PATCHes minutes when Save is clicked with a changed value", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(fixture);
    (api.patch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ...fixture.results[0],
      minutes: 30,
    });
    renderWithClient(<SchedulesSection />);

    const input = await screen.findByLabelText(/Minutes for/i);
    fireEvent.change(input, { target: { value: "30" } });

    const save = screen.getByRole("button", { name: /Save/i });
    expect(save).not.toBeDisabled();
    fireEvent.click(save);

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        "/api/settings/schedules/knowledge.index_every_15m/",
        { minutes: 30 },
      );
    });
  });

  it("disables Save when minutes is out of range", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(fixture);
    renderWithClient(<SchedulesSection />);

    const input = await screen.findByLabelText(/Minutes for/i);
    fireEvent.change(input, { target: { value: "0" } });
    expect(screen.getByRole("button", { name: /Save/i })).toBeDisabled();
  });
});
