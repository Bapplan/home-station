/**
 * RelativeTime — renders distance + handles null fallback.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { RelativeTime } from "./RelativeTime";

describe("RelativeTime", () => {
  it("renders a relative distance for a recent timestamp", () => {
    const oneMinuteAgo = new Date(Date.now() - 60_000);
    render(<RelativeTime date={oneMinuteAgo} />);
    expect(
      screen.getByText(/ago|less than|about/i),
    ).toBeInTheDocument();
  });

  it("falls back to the placeholder when date is null", () => {
    render(<RelativeTime date={null} fallback="never" />);
    expect(screen.getByText("never")).toBeInTheDocument();
  });
});
