/**
 * PulseDot — animation only on the "ok" tone.
 *
 * The ping element is rendered conditionally; assert by counting the
 * elements with the animate-ping class inside the dot wrapper.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { PulseDot } from "./PulseDot";

describe("PulseDot", () => {
  it("pulses on 'ok' (healthy)", () => {
    const { container } = render(<PulseDot tone="healthy" />);
    const ping = container.querySelector(".animate-ping");
    expect(ping).not.toBeNull();
  });

  it("does NOT pulse on alert tones (warn, down)", () => {
    const { container: warn } = render(<PulseDot tone="stale" />);
    expect(warn.querySelector(".animate-ping")).toBeNull();

    const { container: down } = render(<PulseDot tone="down" />);
    expect(down.querySelector(".animate-ping")).toBeNull();
  });
});
