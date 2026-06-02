/**
 * PageTree — left-rail file tree of knowledge pages, grouped by directory.
 *
 *  ┌── inbox
 *  │   └── 2026-05-29 — incoming.md
 *  ├── projects
 *  │   ├── c-app
 *  │   └── ikan-bakar-pos
 *  └── business
 *      └── …
 *
 * The vault layout maps cleanly onto a path tree, so the component
 * builds nested nodes once from the flat KnowledgePage list and renders
 * the result. Selecting a leaf calls onSelect with the page id.
 */
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, FileText, Folder } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { KnowledgePage } from "@/lib/api/knowledge";
import { cn } from "@/lib/utils";

type PageTreeProps = {
  pages: KnowledgePage[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

// ─────────────────────────────────────────────
// Internal node shape
// ─────────────────────────────────────────────
type TreeNode = {
  name: string;
  /** undefined for folders, defined for leaves. */
  page?: KnowledgePage;
  children: Map<string, TreeNode>;
};

function buildTree(pages: KnowledgePage[]): TreeNode {
  const root: TreeNode = { name: "", children: new Map() };
  for (const page of pages) {
    const parts = page.path.split("/").filter(Boolean);
    let node = root;
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i];
      const isLeaf = i === parts.length - 1;
      let child = node.children.get(part);
      if (!child) {
        child = { name: part, children: new Map() };
        node.children.set(part, child);
      }
      if (isLeaf) child.page = page;
      node = child;
    }
  }
  return root;
}

export function PageTree({ pages, selectedId, onSelect }: PageTreeProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return pages;
    const q = query.toLowerCase();
    return pages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) || p.path.toLowerCase().includes(q),
    );
  }, [pages, query]);

  const tree = useMemo(() => buildTree(filtered), [filtered]);

  return (
    <div className="flex h-full flex-col gap-2">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Filter pages…"
        className="h-8"
      />
      <div className="flex-1 overflow-auto text-sm">
        {tree.children.size === 0 ? (
          <p className="px-2 py-3 text-xs text-muted-foreground">
            No pages match.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {[...tree.children.values()].map((child) => (
              <Node
                key={child.name}
                node={child}
                depth={0}
                selectedId={selectedId}
                onSelect={onSelect}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Recursive node — folder vs leaf
// ─────────────────────────────────────────────
function Node({
  node,
  depth,
  selectedId,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(depth < 1);
  const isFolder = node.children.size > 0;
  const pad = { paddingLeft: `${depth * 12 + 6}px` };

  if (!isFolder && node.page) {
    const isActive = selectedId === node.page.id;
    return (
      <li>
        <button
          type="button"
          style={pad}
          onClick={() => node.page && onSelect(node.page.id)}
          className={cn(
            "flex w-full items-center gap-2 rounded px-1 py-1 text-left hover:bg-accent/40",
            isActive && "bg-accent text-accent-foreground",
          )}
        >
          <FileText className="size-3.5 shrink-0 opacity-60" aria-hidden />
          <span className="truncate">{node.page.title || node.name}</span>
        </button>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        style={pad}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1.5 rounded px-1 py-1 text-left hover:bg-accent/30"
      >
        {open ? (
          <ChevronDown className="size-3.5 opacity-60" aria-hidden />
        ) : (
          <ChevronRight className="size-3.5 opacity-60" aria-hidden />
        )}
        <Folder className="size-3.5 opacity-60" aria-hidden />
        <span className="truncate font-medium text-muted-foreground">
          {node.name}
        </span>
      </button>
      {open ? (
        <ul className="space-y-0.5">
          {[...node.children.values()].map((child) => (
            <Node
              key={child.name}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
