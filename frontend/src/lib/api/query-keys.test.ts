/**
 * query-keys — factories return stable arrays so TanStack Query
 * invalidation matches across components.
 */
import { describe, expect, it } from "vitest";
import { queryKeys } from "./query-keys";

describe("queryKeys", () => {
  it("dashboard.summary is a stable namespace tuple", () => {
    expect(queryKeys.dashboard.summary()).toEqual(["dashboard", "summary"]);
  });

  it("projects.detail nests under the projects namespace", () => {
    expect(queryKeys.projects.detail("c-app")).toEqual([
      "projects",
      "detail",
      "c-app",
    ]);
    // The list of all queryKeys.projects.* must share the same prefix
    // so a single invalidate matches them all.
    expect(queryKeys.projects.detail("c-app")[0]).toBe(
      queryKeys.projects.all[0],
    );
  });

  it("review.list distinguishes filtered + unfiltered states", () => {
    expect(queryKeys.review.list()).toEqual(["review", "list"]);
    expect(queryKeys.review.list("open")).toEqual(["review", "list", "open"]);
  });
});
