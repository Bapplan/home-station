/**
 * status.ts — alias resolution + priority mapping.
 */
import { describe, expect, it } from "vitest";
import { PRIORITY_TONE, resolveTone } from "./status";

describe("resolveTone", () => {
  it("maps domain aliases to the canonical tone", () => {
    expect(resolveTone("healthy")).toBe("ok");
    expect(resolveTone("approved")).toBe("ok");
    expect(resolveTone("stale")).toBe("warn");
    expect(resolveTone("error")).toBe("down");
    expect(resolveTone("rejected")).toBe("down");
    expect(resolveTone("syncing")).toBe("info");
    expect(resolveTone("archived")).toBe("idle");
  });

  it("falls back to idle for unknown input", () => {
    expect(resolveTone("complete-nonsense")).toBe("idle");
  });
});

describe("PRIORITY_TONE", () => {
  it("escalates from low → urgent across the spectrum", () => {
    expect(PRIORITY_TONE.low).toBe("idle");
    expect(PRIORITY_TONE.normal).toBe("info");
    expect(PRIORITY_TONE.high).toBe("warn");
    expect(PRIORITY_TONE.urgent).toBe("down");
  });
});
