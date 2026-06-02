/**
 * DataList — dual render: table on >= md, card list below md.
 *
 * Uses the matchMedia setter from the test setup to flip the viewport
 * deterministically; remounts the component each time so the hook
 * re-reads its initial state.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DataList, type DataListColumn } from "./DataList";
import { setMatchMedia } from "@/test/setup";

type Row = { id: string; name: string; status: string };
const rows: Row[] = [
  { id: "a", name: "Alpha", status: "ok" },
  { id: "b", name: "Bravo", status: "warn" },
];
const columns: DataListColumn<Row>[] = [
  { id: "name", header: "Name", primary: true, cell: (r) => r.name },
  { id: "status", header: "Status", cell: (r) => r.status },
];

describe("DataList", () => {
  it("renders as a table on desktop (>= md)", () => {
    setMatchMedia(true);
    render(
      <DataList data={rows} columns={columns} getKey={(r) => r.id} />,
    );

    // Table mode renders a <table> with column headers and rows.
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Alpha")).toBeInTheDocument();
  });

  it("renders as a card list below md", () => {
    setMatchMedia(false);
    render(
      <DataList data={rows} columns={columns} getKey={(r) => r.id} />,
    );

    // Card mode does not render a <table> element.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // Primary column still appears as the card title.
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Bravo")).toBeInTheDocument();
  });
});
