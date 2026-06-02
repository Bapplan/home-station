/**
 * HermesSend — form posts payload to /api/hermes/send/.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HermesSend } from "./HermesSend";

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

describe("HermesSend", () => {
  it("queues the prompt with kind + tags and clears the form on success", async () => {
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      queued: true,
      path: "/hermes-inbox/x.json",
      payload: {},
    });
    renderWithClient(<HermesSend />);

    fireEvent.change(screen.getByPlaceholderText(/What should Hermes do/i), {
      target: { value: "ingest todays log" },
    });
    fireEvent.change(screen.getByPlaceholderText(/tags/i), {
      target: { value: "log, daily" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Queue/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/api/hermes/send/",
        expect.objectContaining({
          prompt: "ingest todays log",
          kind: "task",
          tags: ["log", "daily"],
        }),
      );
    });

    await waitFor(() => {
      expect(
        (screen.getByPlaceholderText(/What should Hermes do/i) as HTMLTextAreaElement)
          .value,
      ).toBe("");
    });
  });

  it("disables Queue when the prompt is empty", () => {
    renderWithClient(<HermesSend />);
    const button = screen.getByRole("button", { name: /Queue/i });
    expect(button).toBeDisabled();
  });
});
