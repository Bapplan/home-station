/**
 * Wiki health page — four buckets from /api/knowledge/health/.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

type Health = {
  total: number;
  missing_frontmatter: number;
  stale: number;
  orphan: number;
  draft: number;
};

/** StatCard — displays a single health metric with a label. */
function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader><CardTitle>{label}</CardTitle></CardHeader>
      <CardContent className="text-3xl font-semibold">{value}</CardContent>
    </Card>
  );
}

export default function WikiRoute() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["knowledge-health"],
    queryFn: () => api.get("/api/knowledge/health/") as Promise<Health>,
  });

  if (isLoading) return <p>Loading…</p>;
  if (error || !data) return <p>Failed to load.</p>;

  return (
    <section className="space-y-4">
      <header className="flex items-baseline gap-3">
        <h1 className="text-2xl font-semibold">Wiki Health</h1>
        <span className="text-sm text-muted-foreground">{data.total} pages indexed</span>
      </header>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Missing frontmatter" value={data.missing_frontmatter} />
        <StatCard label="Stale" value={data.stale} />
        <StatCard label="Draft" value={data.draft} />
        <StatCard label="Orphan" value={data.orphan} />
      </div>
    </section>
  );
}
