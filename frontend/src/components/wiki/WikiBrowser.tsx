/**
 * WikiBrowser — Q4 Browser tab.
 *
 * Two-column layout: page tree on the left, page viewer on the right.
 * Picks a sensible initial selection (first non-inbox page) and tracks
 * the currently selected page id.
 */
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/primitives/EmptyState";
import { usePages } from "@/lib/api/knowledge";
import { PageTree } from "./PageTree";
import { PageViewer } from "./PageViewer";

export function WikiBrowser() {
  const { data: pages, isLoading } = usePages();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // ─────────────────────────────────────────────
  // Pick a default selection when pages first load
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (!pages?.length || selectedId) return;
    const firstNonInbox = pages.find((p) => !p.path.startsWith("inbox/"));
    setSelectedId((firstNonInbox ?? pages[0]).id);
  }, [pages, selectedId]);

  const selected = useMemo(
    () => pages?.find((p) => p.id === selectedId) ?? null,
    [pages, selectedId],
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!pages?.length) {
    return (
      <EmptyState
        variant="empty"
        title="No pages indexed"
        description="Run `just index` to scan the Knowledge Vault."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
      <Card className="h-[70vh] p-3">
        <PageTree
          pages={pages}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </Card>
      <Card className="h-[70vh] p-4">
        <PageViewer page={selected} onSelectPage={setSelectedId} />
      </Card>
    </div>
  );
}
