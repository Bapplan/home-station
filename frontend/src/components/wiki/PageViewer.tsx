/**
 * PageViewer — renders the selected wiki page.
 *
 * Top: title, status badge, "Open in Obsidian" button (obsidian:// URI).
 * Body: react-markdown + remark-gfm, scoped under a `.wiki-prose` class
 * for typography. Wikilinks `[[Title]]` are rewritten to plain text since
 * resolution to in-app links is best done later (Phase 8 graph).
 * Right rail: frontmatter sidebar + backlinks panel.
 */
import { ExternalLink } from "lucide-react";
import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/primitives/EmptyState";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import {
  useBacklinks,
  usePageContent,
  type Backlink,
  type KnowledgePage,
} from "@/lib/api/knowledge";

type PageViewerProps = {
  page: KnowledgePage | null;
  vaultName?: string;
  onSelectPage: (id: string) => void;
};

const WIKILINK_RE = /\[\[([^\]\|#]+?)(?:[#\|][^\]]*)?\]\]/g;

export function PageViewer({ page, vaultName, onSelectPage }: PageViewerProps) {
  const content = usePageContent(page?.id ?? null);
  const backlinks = useBacklinks(page?.id ?? null);

  const obsidianUri = useMemo(() => {
    if (!page) return null;
    const vault = vaultName ?? "knowledge-vault";
    const file = page.path.replace(/\.md$/, "");
    return `obsidian://open?vault=${encodeURIComponent(
      vault,
    )}&file=${encodeURIComponent(file)}`;
  }, [page, vaultName]);

  if (!page) {
    return (
      <EmptyState
        variant="empty"
        title="Select a page"
        description="Pick a page from the tree on the left to read it here."
      />
    );
  }

  return (
    <div className="grid h-full grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <article className="flex flex-col gap-3 overflow-auto">
        <header className="flex flex-wrap items-baseline gap-3">
          <h2 className="text-xl font-semibold">{page.title}</h2>
          <StatusBadge tone={page.status}>{page.status}</StatusBadge>
          <code className="text-xs text-muted-foreground">{page.path}</code>
          {obsidianUri ? (
            <a
              href={obsidianUri}
              target="_blank"
              rel="noreferrer"
              className="ml-auto"
            >
              <Button size="sm" variant="outline">
                <ExternalLink className="size-3.5" aria-hidden />
                Open in Obsidian
              </Button>
            </a>
          ) : null}
        </header>

        <div className="wiki-prose">
          {content.isLoading ? (
            <>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="mt-2 h-4 w-1/2" />
              <Skeleton className="mt-2 h-4 w-2/3" />
            </>
          ) : content.error ? (
            <p className="text-sm text-rose-400">
              Failed to load page content.
            </p>
          ) : content.data ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {strippedWikilinks(content.data.content)}
            </ReactMarkdown>
          ) : null}
        </div>
      </article>

      <aside className="flex flex-col gap-3">
        <FrontmatterPanel page={page} fileModifiedAt={content.data?.file_modified_at} />
        <BacklinksPanel
          loading={backlinks.isLoading}
          items={backlinks.data ?? []}
          onSelect={onSelectPage}
        />
      </aside>
    </div>
  );
}

// ─────────────────────────────────────────────
// Wikilink stripping — keep label, drop brackets
// "see [[Other]]" → "see Other"
// ─────────────────────────────────────────────
function strippedWikilinks(text: string): string {
  return text.replace(WIKILINK_RE, "$1");
}

// ─────────────────────────────────────────────
// Frontmatter sidebar
// ─────────────────────────────────────────────
function FrontmatterPanel({
  page,
  fileModifiedAt,
}: {
  page: KnowledgePage;
  fileModifiedAt: string | null | undefined;
}) {
  const entries = Object.entries(page.frontmatter ?? {});
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Frontmatter</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        {entries.length === 0 ? (
          <p className="text-muted-foreground">No frontmatter.</p>
        ) : (
          <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1">
            {entries.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-muted-foreground">{key}</dt>
                <dd className="truncate font-mono">
                  {Array.isArray(value)
                    ? value.join(", ")
                    : typeof value === "object" && value !== null
                      ? JSON.stringify(value)
                      : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <div className="border-t pt-2 text-muted-foreground">
          modified <RelativeTime date={fileModifiedAt ?? null} />
        </div>
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────
// Backlinks panel
// ─────────────────────────────────────────────
function BacklinksPanel({
  loading,
  items,
  onSelect,
}: {
  loading: boolean;
  items: Backlink[];
  onSelect: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Backlinks</CardTitle>
      </CardHeader>
      <CardContent className="text-xs">
        {loading ? (
          <Skeleton className="h-4 w-2/3" />
        ) : items.length === 0 ? (
          <p className="text-muted-foreground">No backlinks.</p>
        ) : (
          <ul className="space-y-1">
            {items.map((link) => (
              <li key={link.id}>
                <button
                  type="button"
                  className="text-left text-foreground hover:underline"
                  onClick={() => onSelect(link.id)}
                >
                  {link.title}
                </button>
                <span className="ml-1 text-muted-foreground">{link.path}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
