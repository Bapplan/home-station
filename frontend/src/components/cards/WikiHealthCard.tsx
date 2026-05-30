/**
 * Stale wiki pages count — from /api/dashboard/summary/.
 * Shares the ["dashboard-summary"] queryKey so TanStack Query de-dupes the request.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

type Summary = { wiki_stale: number };

export function WikiHealthCard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => api.get("/api/dashboard/summary/") as Promise<Summary>,
  });
  return (
    <Card>
      <CardHeader><CardTitle>Stale Wiki Pages</CardTitle></CardHeader>
      <CardContent className="text-3xl font-semibold">
        {isLoading ? "…" : error ? "—" : (data?.wiki_stale ?? 0)}
      </CardContent>
    </Card>
  );
}
