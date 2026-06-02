/**
 * nav-config — every route is unique + Settings stays out of the groups.
 *
 * Catches the common bug where copy-pasting an item leaves two routes
 * pointing at the same path.
 */
import { describe, expect, it } from "vitest";
import { ALL_NAV_ITEMS, NAV_GROUPS, SETTINGS_ITEM } from "./nav-config";

describe("nav-config", () => {
  it("has no duplicate routes across groups + settings", () => {
    const paths = ALL_NAV_ITEMS.map((i) => i.to);
    const unique = new Set(paths);
    expect(unique.size).toBe(paths.length);
  });

  it("settings is not also inside any group", () => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        expect(item.to).not.toBe(SETTINGS_ITEM.to);
      }
    }
  });

  it("declares the 11 sidebar routes from Q7", () => {
    expect(ALL_NAV_ITEMS).toHaveLength(11);
  });
});
