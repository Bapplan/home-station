/**
 * MountsSection — read-only display of external compose mounts.
 *
 * Each row shows the env var, resolved path, mode (ro/rw), and whether
 * the path exists on the runtime filesystem. Hermes inbox is the only
 * :rw mount per D2 — the badge tone reflects that.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { useMounts } from "@/lib/api/settings";

export function MountsSection() {
  const { data, isLoading } = useMounts();
  const rows = data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">External mounts</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-xs text-muted-foreground">
          Compose volumes used by the backend. All external paths are
          read-only except <code>HERMES_INBOX_PATH</code>, the single
          sanctioned :rw write surface for Send-to-Hermes (D2).
        </p>
        {isLoading ? (
          <Skeleton className="h-20" />
        ) : (
          <ul className="space-y-2">
            {rows.map((row) => (
              <li
                key={row.env}
                className="flex flex-wrap items-center gap-3 rounded border bg-muted/20 p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{row.label}</div>
                  <code className="text-xs text-muted-foreground">
                    {row.env} = {row.path}
                  </code>
                </div>
                <StatusBadge tone={row.mode === "rw" ? "warn" : "ok"}>
                  {row.mode}
                </StatusBadge>
                <StatusBadge tone={row.exists ? "ok" : "down"}>
                  {row.exists ? "mounted" : "missing"}
                </StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
