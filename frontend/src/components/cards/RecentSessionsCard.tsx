/**
 * Recent agent sessions — last 5 rows from /api/agents/sessions/.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

type Session = {
  id: string;
  summary: string;
  started_at: string;
};

export function RecentSessionsCard() {
  const { data } = useQuery({
    queryKey: ["agent-sessions"],
    queryFn: () => api.get("/api/agents/sessions/"),
  });
  const rows = toRows<Session>(data).slice(0, 5);
  return (
    <Card>
      <CardHeader><CardTitle>Recent Agent Sessions</CardTitle></CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sessions yet.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {rows.map(s => (
              <li key={s.id} className="truncate">
                {s.summary || "(no summary)"} —
                <span className="text-muted-foreground"> {new Date(s.started_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
