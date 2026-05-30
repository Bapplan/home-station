/**
 * Open review-items count — from /api/dashboard/summary/.
 * Shares the ["dashboard-summary"] queryKey so TanStack Query de-dupes the request.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

type Summary = { open_review_items: number };

export function OpenReviewCard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => api.get("/api/dashboard/summary/") as Promise<Summary>,
  });
  return (
    <Card>
      <CardHeader><CardTitle>Open Review Items</CardTitle></CardHeader>
      <CardContent className="text-3xl font-semibold">
        {isLoading ? "…" : error ? "—" : (data?.open_review_items ?? 0)}
      </CardContent>
    </Card>
  );
}
