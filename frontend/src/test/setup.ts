/**
 * Vitest setup.
 *
 * - Loads jest-dom matchers (toBeInTheDocument, toHaveClass, ...).
 * - Provides a default matchMedia stub so components that read viewport
 *   state (DataList, useIsMobile) do not blow up under jsdom. Tests that
 *   need a specific viewport override this stub per test.
 * - Cleans up the DOM after each test so renders do not leak.
 */
import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => cleanup());

// ─────────────────────────────────────────────
// matchMedia stub — default to "desktop" (matches: true)
// Tests can override via setMatchMedia(matches) helper below.
// ─────────────────────────────────────────────
type MQL = {
  matches: boolean;
  media: string;
  onchange: null;
  addListener: (cb: () => void) => void;
  removeListener: (cb: () => void) => void;
  addEventListener: (event: string, cb: () => void) => void;
  removeEventListener: (event: string, cb: () => void) => void;
  dispatchEvent: () => boolean;
};

export function setMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation(
      (query: string): MQL => ({
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(() => true),
      }),
    ),
  });
}

setMatchMedia(true);
