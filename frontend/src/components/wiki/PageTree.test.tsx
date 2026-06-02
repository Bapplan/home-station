/**
 * PageTree — renders a nested tree from flat KnowledgePage rows and
 * fires onSelect with the right id when a leaf is clicked.
 */
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PageTree } from "./PageTree";
import type { KnowledgePage } from "@/lib/api/knowledge";

const pages: KnowledgePage[] = [
  page("p1", "C-App Architecture", "projects/c-app/ARCHITECTURE.md"),
  page("p2", "C-App Decisions", "projects/c-app/DECISIONS.md"),
  page("p3", "Business Plan", "business/plan.md"),
];

function page(id: string, title: string, path: string): KnowledgePage {
  return {
    id,
    title,
    slug: title.toLowerCase().replace(/\s+/g, "-"),
    path,
    status: "approved",
    project: null,
    frontmatter: {},
    summary: "",
    tags: [],
    file_modified_at: null,
    last_indexed_at: null,
  };
}

describe("PageTree", () => {
  it("renders folders and leaves grouped by directory", () => {
    render(
      <PageTree pages={pages} selectedId={null} onSelect={() => {}} />,
    );
    // Top-level folders auto-open (depth < 1); their leaves (depth=1) too
    // since this fixture's only leaves under `business` are at depth=1.
    expect(screen.getByText("projects")).toBeInTheDocument();
    expect(screen.getByText("business")).toBeInTheDocument();
    expect(screen.getByText("Business Plan")).toBeInTheDocument();
    // c-app sits at depth=1 → closed by default; expand to reveal leaves
    fireEvent.click(screen.getByText("c-app"));
    expect(screen.getByText("C-App Architecture")).toBeInTheDocument();
    expect(screen.getByText("C-App Decisions")).toBeInTheDocument();
  });

  it("calls onSelect with the page id when a leaf is clicked", () => {
    const onSelect = vi.fn();
    render(
      <PageTree pages={pages} selectedId={null} onSelect={onSelect} />,
    );
    // "Business Plan" is depth=1 under the auto-open "business" folder
    fireEvent.click(screen.getByText("Business Plan"));
    expect(onSelect).toHaveBeenCalledWith("p3");
  });

  it("filters pages by query against title or path", () => {
    render(
      <PageTree pages={pages} selectedId={null} onSelect={() => {}} />,
    );
    const filter = screen.getByPlaceholderText(/Filter pages/i);
    fireEvent.change(filter, { target: { value: "business" } });
    expect(screen.getByText("Business Plan")).toBeInTheDocument();
    expect(screen.queryByText("C-App Architecture")).not.toBeInTheDocument();
  });
});
