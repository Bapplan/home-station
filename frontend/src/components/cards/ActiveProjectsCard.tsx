/**
 * Active projects card — count from /api/dashboard/summary/.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

type Summary = { active_projects: number };

export function ActiveProjectsCard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: () => api.get("/api/dashboard/summary/") as Promise<Summary>,
  });
  return (
    <Card>
      <CardHeader><CardTitle>Active Projects</CardTitle></CardHeader>
      <CardContent className="text-3xl font-semibold">
        {isLoading ? "…" : error ? "—" : (data?.active_projects ?? 0)}
      </CardContent>
    </Card>
  );
}
