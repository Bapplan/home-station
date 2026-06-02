/**
 * WikiInbox — Q12 third tab.
 *
 * Lists the files in `<vault>/inbox/` — the one sanctioned write target
 * for automated agents. Each row shows the relative path, size, and
 * relative modified time. Clicking a row currently has no destination
 * (review queue integration is Phase 9); for now we render the path as
 * an obsidian:// link so the user can open the file directly.
 */
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { EmptyState } from "@/components/primitives/EmptyState";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { useInbox, type InboxItem } from "@/lib/api/knowledge";

const VAULT_NAME = "knowledge-vault";

function obsidianHref(path: string): string {
  const file = path.replace(/\.md$/, "");
  return `obsidian://open?vault=${encodeURIComponent(
    VAULT_NAME,
  )}&file=${encodeURIComponent(file)}`;
}

export function WikiInbox() {
  const { data, isLoading } = useInbox();
  const items = data ?? [];

  const columns: DataListColumn<InboxItem>[] = [
    {
      id: "name",
      header: "Name",
      primary: true,
      cell: (item) => (
        <a
          href={obsidianHref(item.path)}
          className="text-foreground hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          {item.name}
        </a>
      ),
    },
    {
      id: "path",
      header: "Path",
      cell: (item) => (
        <code className="text-xs text-muted-foreground">{item.path}</code>
      ),
    },
    {
      id: "size",
      header: "Size",
      cell: (item) => (
        <span className="text-xs text-muted-foreground">{item.size} B</span>
      ),
    },
    {
      id: "modified",
      header: "Modified",
      cell: (item) => <RelativeTime date={item.modified_at} />,
    },
  ];

  if (isLoading) return <p className="text-sm">Loading inbox…</p>;

  return (
    <Card className="p-4">
      <DataList
        data={items}
        columns={columns}
        getKey={(item) => item.path}
        empty={
          <EmptyState
            variant="empty"
            title="Inbox is empty"
            description="Items dropped into `<vault>/inbox/` will appear here for review."
          />
        }
      />
    </Card>
  );
}
