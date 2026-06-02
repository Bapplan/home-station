/**
 * StatusBadge — domain aliases resolve to tone tokens.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "./StatusBadge";

describe("StatusBadge", () => {
  it("resolves domain aliases (healthy → ok, stale → warn, error → down)", () => {
    render(
      <div>
        <StatusBadge tone="healthy">healthy</StatusBadge>
        <StatusBadge tone="stale">stale</StatusBadge>
        <StatusBadge tone="error">error</StatusBadge>
        <StatusBadge tone="unknown">unknown</StatusBadge>
      </div>,
    );

    expect(screen.getByText("healthy").closest("span")).toHaveAttribute(
      "data-tone",
      "ok",
    );
    expect(screen.getByText("stale").closest("span")).toHaveAttribute(
      "data-tone",
      "warn",
    );
    expect(screen.getByText("error").closest("span")).toHaveAttribute(
      "data-tone",
      "down",
    );
    expect(screen.getByText("unknown").closest("span")).toHaveAttribute(
      "data-tone",
      "idle",
    );
  });
});
