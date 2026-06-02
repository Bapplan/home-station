/**
 * Project detail — Q12 grouped tabs.
 *
 *  ┌─────────────────────────────────────────────────────────────────┐
 *  │ Header: name · status badge · readiness                          │
 *  ├──────────────┬──────────────┬──────────────┬─────────────────────┤
 *  │ Overview     │ Knowledge    │ Activity     │ Issues              │
 *  │ paths, desc, │ docs + wiki  │ git metadata │ open review items   │
 *  │ readiness    │ pages merged │ + sessions   │ + project services  │
 *  └──────────────┴──────────────┴──────────────┴─────────────────────┘
 *
 * Knowledge tab fetches `/api/knowledge/pages/` and `/api/documents/` in
 * parallel and merges them client-side, sorted by most-recent activity
 * (D5 — no backend aggregator endpoint yet).
 */
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { EmptyState } from "@/components/primitives/EmptyState";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/api/query-keys";
import { toRows } from "@/lib/toRows";

// ─────────────────────────────────────────────
// API shapes — narrow types for the bits this page reads
// ─────────────────────────────────────────────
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

type KnowledgePage = {
  id: string;
  title: string;
  path: string;
  status: string;
  project: string | null;
  file_modified_at: string | null;
  last_indexed_at: string | null;
};

type Document = {
  id: string;
  title: string;
  path: string;
  document_type: string;
  project: string | null;
  updated_at: string | null;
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
  priority?: string;
};

// ─────────────────────────────────────────────
// Knowledge merge row — unifies KnowledgePage + Document for one DataList
// ─────────────────────────────────────────────
type KnowledgeRow = {
  id: string;
  kind: "page" | "document";
  title: string;
  path: string;
  subkind: string;
  updatedAt: string | null;
};

export default function ProjectDetailRoute() {
  const { slug } = useParams({ strict: false }) as { slug: string };

  const project = useQuery<Project>({
    queryKey: queryKeys.projects.detail(slug),
    queryFn: () =>
      api.get(
        `/api/projects/${slug}/` as `/api/projects/{slug}/`,
      ) as Promise<Project>,
  });

  if (project.isLoading) return <p>Loading…</p>;
  if (project.error || !project.data) return <p>Project not found.</p>;
  const p = project.data;

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-semibold">{p.name}</h1>
        <StatusBadge tone={p.status}>{p.status}</StatusBadge>
        <span className="text-sm text-muted-foreground">
          Readiness {p.readiness_score}
        </span>
      </header>

      {p.description ? <p className="text-sm">{p.description}</p> : null}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="issues">Issues</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab project={p} />
        </TabsContent>

        <TabsContent value="knowledge">
          <KnowledgeTab project={p} />
        </TabsContent>

        <TabsContent value="activity">
          <ActivityTab project={p} />
        </TabsContent>

        <TabsContent value="issues">
          <IssuesTab project={p} />
        </TabsContent>
      </Tabs>
    </section>
  );
}

// ─────────────────────────────────────────────
// Overview — paths + stack/tags
// ─────────────────────────────────────────────
function OverviewTab({ project }: { project: Project }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Paths</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <PathRow label="local" value={project.local_path} />
          <PathRow label="wiki" value={project.wiki_path} />
          <PathRow label="repo" value={project.repo_url} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Stack &amp; tags</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <ChipRow label="Stack" items={project.stack} />
          <ChipRow label="Tags" items={project.tags} />
        </CardContent>
      </Card>
    </div>
  );
}

function PathRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-muted-foreground">{label}: </span>
      <code className="text-xs">{value || "—"}</code>
    </div>
  );
}

function ChipRow({ label, items }: { label: string; items: string[] }) {
  if (!items?.length) {
    return (
      <div className="text-muted-foreground">{label}: none.</div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground">{label}:</span>
      {items.map((tag) => (
        <StatusBadge key={tag} tone="info">
          {tag}
        </StatusBadge>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// Knowledge — docs + wiki pages merged client-side (D5)
// ─────────────────────────────────────────────
function KnowledgeTab({ project }: { project: Project }) {
  const pages = useQuery({
    queryKey: queryKeys.knowledge.pages(),
    queryFn: () => api.get("/api/knowledge/pages/" as never),
  });
  const documents = useQuery({
    queryKey: queryKeys.documents.list(),
    queryFn: () => api.get("/api/documents/" as never),
  });

  const isLoading = pages.isLoading || documents.isLoading;

  const merged: KnowledgeRow[] = [
    ...toRows<KnowledgePage>(pages.data)
      .filter((page) => page.project === project.id)
      .map<KnowledgeRow>((page) => ({
        id: `page-${page.id}`,
        kind: "page",
        title: page.title,
        path: page.path,
        subkind: page.status,
        updatedAt: page.file_modified_at ?? page.last_indexed_at,
      })),
    ...toRows<Document>(documents.data)
      .filter((doc) => doc.project === project.id)
      .map<KnowledgeRow>((doc) => ({
        id: `doc-${doc.id}`,
        kind: "document",
        title: doc.title,
        path: doc.path,
        subkind: doc.document_type,
        updatedAt: doc.updated_at,
      })),
  ].sort((a, b) => {
    const aT = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
    const bT = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
    return bT - aT;
  });

  if (isLoading) return <p className="text-sm">Loading knowledge…</p>;

  const columns: DataListColumn<KnowledgeRow>[] = [
    {
      id: "title",
      header: "Title",
      primary: true,
      cell: (row) => (
        <span>
          <span className="font-medium">{row.title}</span>
          <span className="ml-2 text-xs text-muted-foreground">{row.path}</span>
        </span>
      ),
    },
    {
      id: "kind",
      header: "Kind",
      cell: (row) => (
        <StatusBadge tone="info">
          {row.kind === "page" ? "wiki" : "document"}
        </StatusBadge>
      ),
    },
    {
      id: "subkind",
      header: "Type",
      cell: (row) => (
        <span className="text-muted-foreground">{row.subkind}</span>
      ),
    },
    {
      id: "updated",
      header: "Updated",
      cell: (row) => <RelativeTime date={row.updatedAt} />,
    },
  ];

  return (
    <DataList
      data={merged}
      columns={columns}
      getKey={(row) => row.id}
      empty={
        <EmptyState
          variant="empty"
          title="No knowledge for this project yet"
          description="Wiki pages and documents linked to this project will appear here."
        />
      }
    />
  );
}

// ─────────────────────────────────────────────
// Activity — git metadata + recent agent sessions
// ─────────────────────────────────────────────
function ActivityTab({ project }: { project: Project }) {
  const sessions = useQuery({
    queryKey: queryKeys.agents.sessions(),
    queryFn: () => api.get("/api/agents/sessions/" as never),
  });

  const ownSessions = toRows<Session>(sessions.data)
    .filter((s) => s.project === project.id)
    .slice(0, 20);

  const sessionColumns: DataListColumn<Session>[] = [
    {
      id: "summary",
      header: "Summary",
      primary: true,
      cell: (s) => s.summary || "(no summary)",
    },
    {
      id: "started_at",
      header: "Started",
      cell: (s) => <RelativeTime date={s.started_at} />,
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Git</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          {Object.keys(project.git_metadata ?? {}).length === 0 ? (
            <p className="text-muted-foreground">
              No git metadata cached yet. Run `just scan-repos`.
            </p>
          ) : (
            <pre className="overflow-x-auto text-xs">
              {JSON.stringify(project.git_metadata, null, 2)}
            </pre>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent agent sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <DataList
            data={ownSessions}
            columns={sessionColumns}
            getKey={(s) => s.id}
            empty={
              <EmptyState
                variant="empty"
                title="No sessions yet"
                description="Agent sessions attached to this project will appear here."
              />
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────
// Issues — open review items + project-scoped services
// ─────────────────────────────────────────────
function IssuesTab({ project }: { project: Project }) {
  const reviewItems = useQuery({
    queryKey: queryKeys.review.list(),
    queryFn: () => api.get("/api/review-items/" as never),
  });

  const openReviews = toRows<ReviewItem>(reviewItems.data)
    .filter(
      (r) => r.status === "open" && r.source_path?.includes(project.slug),
    )
    .slice(0, 20);

  const columns: DataListColumn<ReviewItem>[] = [
    {
      id: "title",
      header: "Title",
      primary: true,
      cell: (r) => (
        <Link to="/review" className="hover:underline">
          {r.title}
        </Link>
      ),
    },
    {
      id: "priority",
      header: "Priority",
      cell: (r) => (
        <StatusBadge tone={r.priority ?? "normal"}>
          {r.priority ?? "normal"}
        </StatusBadge>
      ),
    },
    {
      id: "type",
      header: "Type",
      cell: (r) => (
        <span className="text-muted-foreground text-xs">{r.item_type}</span>
      ),
    },
  ];

  return (
    <DataList
      data={openReviews}
      columns={columns}
      getKey={(r) => r.id}
      empty={
        <EmptyState
          variant="empty"
          title="No open issues"
          description="Review items mentioning this project's slug will appear here."
        />
      }
    />
  );
}
