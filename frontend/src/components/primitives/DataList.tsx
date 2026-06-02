/**
 * DataList — responsive list primitive used everywhere a table appears.
 *
 * Per Q9 the same data renders as a shadcn Table on `md` and up, and as
 * a stacked Card list below `md` (mobile / narrow). The component owns
 * the breakpoint detection so call sites stay declarative — they pass a
 * column spec and a row keyer, the layout switch happens here.
 *
 * The `primary` column is used as the card title on mobile; all other
 * columns render below as label/value pairs.
 */
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const MD_QUERY = "(min-width: 768px)";

export type DataListColumn<T> = {
  /** Stable id; used as React key for cells. */
  id: string;
  /** Column header (table mode) and label (card mode). */
  header: ReactNode;
  /** Cell renderer. */
  cell: (row: T) => ReactNode;
  /** Marks the primary column used as card title on mobile. */
  primary?: boolean;
  /** Optional className for header / cell. */
  className?: string;
};

type DataListProps<T> = {
  data: readonly T[];
  columns: readonly DataListColumn<T>[];
  getKey: (row: T) => string;
  /** Row click handler (table mode adds hover style). */
  onRowClick?: (row: T) => void;
  /** Slot for empty state when data is []. */
  empty?: ReactNode;
  className?: string;
};

// ─────────────────────────────────────────────
// matchMedia hook with SSR-safe default
// ─────────────────────────────────────────────
function useIsMdUp(): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined"
      ? true
      : window.matchMedia(MD_QUERY).matches,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(MD_QUERY);
    const handler = (event: MediaQueryListEvent) => setMatches(event.matches);
    mq.addEventListener("change", handler);
    setMatches(mq.matches);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return matches;
}

export function DataList<T>({
  data,
  columns,
  getKey,
  onRowClick,
  empty,
  className,
}: DataListProps<T>) {
  const isMdUp = useIsMdUp();

  if (data.length === 0 && empty) {
    return <>{empty}</>;
  }

  if (isMdUp) {
    return (
      <Table className={className} data-layout="table">
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.id} className={col.className}>
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow
              key={getKey(row)}
              data-row-key={getKey(row)}
              className={onRowClick ? "cursor-pointer" : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((col) => (
                <TableCell key={col.id} className={cn("h-9", col.className)}>
                  {col.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  // ─────────────────────────────────────────────
  // Card list (below md)
  // ─────────────────────────────────────────────
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const rest = columns.filter((c) => c.id !== primary.id);

  return (
    <div
      className={cn("flex flex-col gap-2", className)}
      data-layout="cards"
    >
      {data.map((row) => (
        <Card
          key={getKey(row)}
          data-row-key={getKey(row)}
          className={onRowClick ? "cursor-pointer hover:bg-accent/40" : undefined}
          onClick={onRowClick ? () => onRowClick(row) : undefined}
        >
          <CardContent className="p-4">
            <div className="text-sm font-medium">{primary.cell(row)}</div>
            {rest.length ? (
              <dl className="mt-2 grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1 text-xs">
                {rest.map((col) => (
                  <div key={col.id} className="contents">
                    <dt className="text-muted-foreground">{col.header}</dt>
                    <dd>{col.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
