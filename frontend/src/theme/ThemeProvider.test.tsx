/**
 * ThemeProvider — children render and next-themes is mounted.
 *
 * The provider's correctness lives in next-themes itself; this smoke
 * test just guards against the wrapper accidentally short-circuiting
 * children or throwing on mount.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "./ThemeProvider";

describe("ThemeProvider", () => {
  it("renders children inside the provider", () => {
    render(
      <ThemeProvider>
        <div>theme-child</div>
      </ThemeProvider>,
    );
    expect(screen.getByText("theme-child")).toBeInTheDocument();
  });
});
