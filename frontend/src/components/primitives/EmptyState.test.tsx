/**
 * EmptyState — both variants render; `empty` CTA fires.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { EmptyState } from "./EmptyState";
import { SPEC_PHASES } from "@/lib/spec-phases";

describe("EmptyState", () => {
  it("renders the empty variant with title + description + CTA", () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        variant="empty"
        title="No projects yet"
        description="Run the scanner to discover repos."
        cta={{ label: "Scan now", onClick }}
      />,
    );

    expect(screen.getByText("No projects yet")).toBeInTheDocument();
    expect(screen.getByText("Run the scanner to discover repos.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Scan now" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders the stub variant with phase reference", () => {
    render(
      <EmptyState
        variant="stub"
        title="Hermes integration"
        phase={SPEC_PHASES.hermes}
      />,
    );

    expect(screen.getByText("Hermes integration")).toBeInTheDocument();
    // "Phase 4" appears twice (sub-line + spec footer); use getAllByText.
    expect(screen.getAllByText(/Phase 4/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText("Live Hermes agent status from ~/.hermes:ro"),
    ).toBeInTheDocument();
  });
});
