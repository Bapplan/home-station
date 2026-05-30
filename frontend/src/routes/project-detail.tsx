/**
 * Project detail — readiness, git metadata, related sessions, open review items.
 * Uses `useParams` to read $slug from the active route.
 */
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

type Project = {
  id: string;
  slug: string;
  name: string;
  status: string;
  description: string;
  local_path: string;
  wiki_path: string;
  repo_url: string;
  readiness_score: number;
  stack: string[];
  tags: string[];
  git_metadata: Record<string, unknown>;
};

type Session = {
  id: string;
  summary: string;
  started_at: string;
  project: string | null;
};

type ReviewItem = {
  id: string;
  title: string;
  status: string;
  item_type: string;
  source_path: string;
};

export default function ProjectDetailRoute() {
  const { slug } = useParams({ strict: false }) as { slug: string };

  const project = useQuery({
    queryKey: ["project", slug],
    queryFn: () => api.get(`/api/projects/${slug}/` as `/api/projects/{slug}/`) as Promise<Project>,
  });
  const sessions = useQuery({
    queryKey: ["agent-sessions"],
    queryFn: () => api.get("/api/agents/sessions/"),
  });
  const reviewItems = useQuery({
    queryKey: ["review-items"],
    queryFn: () => api.get("/api/review-items/"),
  });

  if (project.isLoading) return <p>Loading…</p>;
  if (project.error || !project.data) return <p>Project not found.</p>;
  const p = project.data;

  const ownSessions = toRows<Session>(sessions.data)
    .filter(s => s.project === p.id)
    .slice(0, 10);

  const openReviews = toRows<ReviewItem>(reviewItems.data)
    .filter(r => r.status === "open" && r.source_path.includes(p.slug))
    .slice(0, 10);

  return (
    <section className="space-y-4">
      <header className="flex items-baseline gap-3">
        <h1 className="text-2xl font-semibold">{p.name}</h1>
        <Badge variant="secondary">{p.status}</Badge>
        <span className="text-sm text-muted-foreground">Readiness {p.readiness_score}</span>
      </header>

      {p.description && <p className="text-sm">{p.description}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Paths</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1">
            <div>local: <code>{p.local_path || "—"}</code></div>
            <div>wiki: <code>{p.wiki_path || "—"}</code></div>
            <div>repo: <code>{p.repo_url || "—"}</code></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Git</CardTitle></CardHeader>
          <CardContent className="text-sm">
            <pre className="text-xs overflow-x-auto">
{JSON.stringify(p.git_metadata, null, 2)}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Recent Sessions</CardTitle></CardHeader>
          <CardContent>
            {ownSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">None.</p>
            ) : (
              <ul className="text-sm space-y-1">
                {ownSessions.map(s => (
                  <li key={s.id}>{s.summary || "(no summary)"} —
                    <span className="text-muted-foreground"> {new Date(s.started_at).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Open Review Items</CardTitle></CardHeader>
          <CardContent>
            {openReviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">None.</p>
            ) : (
              <ul className="text-sm space-y-1">
                {openReviews.map(r => (
                  <li key={r.id}>{r.title}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
