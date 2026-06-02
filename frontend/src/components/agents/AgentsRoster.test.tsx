/**
 * AgentsRoster — renders cards + empty state.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AgentsRoster } from "./AgentsRoster";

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

describe("AgentsRoster", () => {
  it("renders one card per agent with its type chip", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: "a1",
        slug: "hermes",
        name: "Hermes",
        agent_type: "hermes",
        description: "Main coordinator",
        metadata: {},
      },
      {
        id: "a2",
        slug: "claude-code",
        name: "Claude Code",
        agent_type: "claude_code",
        description: "CLI coding agent",
        metadata: {},
      },
    ]);

    renderWithClient(<AgentsRoster />);

    expect(await screen.findByText("Hermes")).toBeInTheDocument();
    expect(screen.getByText("Claude Code")).toBeInTheDocument();
    expect(screen.getByText("Main coordinator")).toBeInTheDocument();
  });

  it("shows the empty state when no agents are registered", async () => {
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce([]);
    renderWithClient(<AgentsRoster />);
    expect(
      await screen.findByText(/No agents registered/i),
    ).toBeInTheDocument();
  });
});
