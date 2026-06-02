/**
 * ReviewList — Q12 + Q16 review list with keyboard triage.
 *
 * Renders a DataList of items for the given status filter. Selecting a
 * row opens the ReviewSheet. Keyboard shortcuts (when this component is
 * mounted and visible):
 *   j / ↓     next row
 *   k / ↑     previous row
 *   enter     open sheet for selected row
 *   a         open approve confirm
 *   r         reject selected row (no confirm; soft delete)
 *   esc       close sheet
 *
 * Toast notifications fire on success/failure so the user gets feedback
 * even when their attention is on the next item.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { EmptyState } from "@/components/primitives/EmptyState";
import { PRIORITY_TONE, type Priority } from "@/lib/status";
import {
  useApproveReviewItem,
  useRejectReviewItem,
  useReviewItems,
  type ReviewItem,
} from "@/lib/api/review";
import { ReviewSheet } from "./ReviewSheet";

type ReviewListProps = {
  status: ReviewItem["status"];
  /** Optional human label rendered in the empty state. */
  emptyTitle?: string;
};

export function ReviewList({ status, emptyTitle }: ReviewListProps) {
  const { data, isLoading } = useReviewItems(status);
  const items = useMemo(() => data ?? [], [data]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const selected = items[selectedIndex] ?? null;

  const approve = useApproveReviewItem();
  const reject = useRejectReviewItem();
  const pending = approve.isPending || reject.isPending;

  // Clamp selection when the list shrinks (e.g. after approve)
  useEffect(() => {
    if (selectedIndex >= items.length && items.length > 0) {
      setSelectedIndex(items.length - 1);
    }
  }, [items.length, selectedIndex]);

  // ─────────────────────────────────────────────
  // Actions
  // ─────────────────────────────────────────────
  const onApprove = useCallback(
    (id: string) => {
      approve.mutate(id, {
        onSuccess: () => {
          toast.success("Approved");
          setSheetOpen(false);
        },
        onError: (err) => toast.error(`Approve failed: ${(err as Error).message}`),
      });
    },
    [approve],
  );

  const onReject = useCallback(
    (id: string) => {
      reject.mutate(id, {
        onSuccess: () => {
          toast("Rejected");
          setSheetOpen(false);
        },
        onError: (err) => toast.error(`Reject failed: ${(err as Error).message}`),
      });
    },
    [reject],
  );

  // ─────────────────────────────────────────────
  // Keyboard triage
  // ─────────────────────────────────────────────
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      // Don't hijack while typing in inputs
      const target = event.target as HTMLElement | null;
      if (target && /input|textarea/i.test(target.tagName)) return;

      if (items.length === 0) return;

      switch (event.key) {
        case "j":
        case "ArrowDown":
          event.preventDefault();
          setSelectedIndex((idx) => Math.min(idx + 1, items.length - 1));
          break;
        case "k":
        case "ArrowUp":
          event.preventDefault();
          setSelectedIndex((idx) => Math.max(idx - 1, 0));
          break;
        case "Enter":
          if (selected) {
            event.preventDefault();
            setSheetOpen(true);
          }
          break;
        case "Escape":
          if (sheetOpen) {
            event.preventDefault();
            setSheetOpen(false);
          }
          break;
        case "a":
          if (selected && selected.status === "open") {
            event.preventDefault();
            onApprove(selected.id);
          }
          break;
        case "r":
          if (selected && selected.status === "open") {
            event.preventDefault();
            onReject(selected.id);
          }
          break;
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items.length, selected, sheetOpen, onApprove, onReject]);

  // ─────────────────────────────────────────────
  // DataList columns
  // ─────────────────────────────────────────────
  const columns: DataListColumn<ReviewItem>[] = [
    {
      id: "title",
      header: "Title",
      primary: true,
      cell: (item) => (
        <span
          className={
            item.id === selected?.id
              ? "font-semibold text-foreground"
              : "text-foreground"
          }
        >
          {item.title}
        </span>
      ),
    },
    {
      id: "type",
      header: "Type",
      cell: (item) => (
        <StatusBadge tone="info">{item.item_type}</StatusBadge>
      ),
    },
    {
      id: "priority",
      header: "Priority",
      cell: (item) => (
        <StatusBadge tone={PRIORITY_TONE[item.priority as Priority]}>
          {item.priority}
        </StatusBadge>
      ),
    },
    {
      id: "created",
      header: "Created",
      cell: (item) => <RelativeTime date={item.created_at} />,
    },
  ];

  if (isLoading) {
    return <Card className="h-32 animate-pulse" />;
  }

  return (
    <>
      <Card className="p-3">
        <DataList
          data={items}
          columns={columns}
          getKey={(item) => item.id}
          onRowClick={(item) => {
            const idx = items.findIndex((i) => i.id === item.id);
            if (idx >= 0) setSelectedIndex(idx);
            setSheetOpen(true);
          }}
          empty={
            <EmptyState
              variant="empty"
              title={emptyTitle ?? "Inbox zero"}
              description="No review items in this bucket."
            />
          }
        />
      </Card>

      {status === "open" && items.length > 0 ? (
        <KeyboardHint />
      ) : null}

      <ReviewSheet
        item={selected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onApprove={onApprove}
        onReject={onReject}
        pending={pending}
      />
    </>
  );
}

// ─────────────────────────────────────────────
// Inline hint — surfaces the keyboard map without a tour
// ─────────────────────────────────────────────
function KeyboardHint() {
  const Key = ({ children }: { children: React.ReactNode }) => (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
      {children}
    </kbd>
  );
  return (
    <p className="text-xs text-muted-foreground">
      <Key>j</Key> / <Key>k</Key> navigate · <Key>enter</Key> open ·
      <Key>a</Key> approve · <Key>r</Key> reject · <Key>esc</Key> close
    </p>
  );
}
