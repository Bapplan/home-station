/**
 * Recent documents card — last 5 rows from /api/documents/.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

type Doc = { id: string; title: string; document_type: string };

export function RecentDocsCard() {
  const { data } = useQuery({
    queryKey: ["documents"],
    queryFn: () => api.get("/api/documents/"),
  });
  const rows = toRows<Doc>(data).slice(0, 5);
  return (
    <Card>
      <CardHeader><CardTitle>Recent Documents</CardTitle></CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No documents indexed yet.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {rows.map(d => (
              <li key={d.id} className="truncate">
                {d.title}
                <span className="ml-2 text-xs text-muted-foreground">{d.document_type}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
