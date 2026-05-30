/**
 * Review queue — list items + approve/reject mutations.
 * Invalidates ["review-items"] on success.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

type ReviewItem = {
  id: string;
  title: string;
  item_type: string;
  status: string;
  priority: string;
  source_path: string;
};

export default function ReviewRoute() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["review-items"],
    queryFn: () => api.get("/api/review-items/"),
  });

  // ─────────────────────────────────────────────
  // Mutations — approve/reject invalidate the list cache on success
  // ─────────────────────────────────────────────
  const approve = useMutation({
    mutationFn: (id: string) =>
      api.post(`/api/review-items/${id}/approve/` as `/api/review-items/{id}/approve/`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["review-items"] }),
  });

  const reject = useMutation({
    mutationFn: (id: string) =>
      api.post(`/api/review-items/${id}/reject/` as `/api/review-items/{id}/reject/`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["review-items"] }),
  });

  const rows = toRows<ReviewItem>(data);
  const open = rows.filter(r => r.status === "open");

  if (isLoading) return <p>Loading…</p>;

  return (
    <section className="space-y-4">
      <header className="flex items-baseline gap-3">
        <h1 className="text-2xl font-semibold">Review Queue</h1>
        <span className="text-sm text-muted-foreground">
          {open.length} open · {rows.length} total
        </span>
      </header>

      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">All caught up.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {open.map(r => (
              <TableRow key={r.id}>
                <TableCell className="truncate max-w-[28rem]">
                  {r.title}
                  {r.source_path && (
                    <div className="text-xs text-muted-foreground">{r.source_path}</div>
                  )}
                </TableCell>
                <TableCell>{r.item_type}</TableCell>
                <TableCell><Badge variant="secondary">{r.priority}</Badge></TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    size="sm"
                    onClick={() => approve.mutate(r.id)}
                    disabled={approve.isPending}
                  >Approve</Button>
                  <Button
                    size="sm" variant="secondary"
                    onClick={() => reject.mutate(r.id)}
                    disabled={reject.isPending}
                  >Reject</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
