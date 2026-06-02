/**
 * WikiHealth — health stats tab.
 *
 * Four KPI cards backed by /api/knowledge/health/. Color tone follows
 * Q17: warn buckets (stale/drafts) tinted amber, structural ones (orphan,
 * missing frontmatter) tinted rose. Total stays neutral.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { useWikiHealth } from "@/lib/api/knowledge";

type Bucket = {
  label: string;
  key: "missing_frontmatter" | "stale" | "draft" | "orphan";
  tone: string;
  hint: string;
};

const BUCKETS: Bucket[] = [
  {
    label: "Missing frontmatter",
    key: "missing_frontmatter",
    tone: "down",
    hint: "Pages without YAML frontmatter — add title/type/tags.",
  },
  {
    label: "Stale",
    key: "stale",
    tone: "warn",
    hint: "Untouched older than 180 days.",
  },
  {
    label: "Drafts",
    key: "draft",
    tone: "warn",
    hint: "Pages with status=draft — promote when ready.",
  },
  {
    label: "Orphans",
    key: "orphan",
    tone: "down",
    hint: "Pages not linked from anywhere.",
  },
];

export function WikiHealth() {
  const { data, isLoading, error } = useWikiHealth();

  if (isLoading) return <Skeleton className="h-32 w-full" />;
  if (error || !data)
    return (
      <p className="text-sm text-rose-400">Failed to load health stats.</p>
    );

  return (
    <section className="space-y-4">
      <header className="flex items-baseline gap-3">
        <h2 className="text-lg font-semibold">Wiki health</h2>
        <span className="text-sm text-muted-foreground">
          {data.total} pages indexed
        </span>
      </header>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {BUCKETS.map((bucket) => (
          <Card key={bucket.key}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm">{bucket.label}</CardTitle>
              <StatusBadge tone={data[bucket.key] > 0 ? bucket.tone : "ok"}>
                {data[bucket.key]}
              </StatusBadge>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {bucket.hint}
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
