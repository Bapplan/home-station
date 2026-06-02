/**
 * AgentsSessions — Q12 Sessions tab.
 *
 * Lists recent agent sessions across every agent. The id-to-name lookup
 * is done client-side by zipping with useAgents so we don't need a
 * separate "session-with-agent" backend endpoint.
 */
import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import {
  DataList,
  type DataListColumn,
} from "@/components/primitives/DataList";
import { EmptyState } from "@/components/primitives/EmptyState";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { useAgents, useAgentSessions, type AgentSession } from "@/lib/api/agents";

export function AgentsSessions() {
  const sessions = useAgentSessions();
  const agents = useAgents();

  const agentName = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of agents.data ?? []) map.set(a.id, a.name);
    return map;
  }, [agents.data]);

  const rows = sessions.data ?? [];

  const columns: DataListColumn<AgentSession>[] = [
    {
      id: "summary",
      header: "Summary",
      primary: true,
      cell: (row) => row.summary || "(no summary)",
    },
    {
      id: "agent",
      header: "Agent",
      cell: (row) => (
        <StatusBadge tone="info">
          {agentName.get(row.agent) ?? row.agent.slice(0, 8)}
        </StatusBadge>
      ),
    },
    {
      id: "started",
      header: "Started",
      cell: (row) => <RelativeTime date={row.started_at} />,
    },
    {
      id: "ended",
      header: "Ended",
      cell: (row) =>
        row.ended_at ? (
          <RelativeTime date={row.ended_at} />
        ) : (
          <StatusBadge tone="ok">live</StatusBadge>
        ),
    },
  ];

  if (sessions.isLoading) return <Card className="h-32 animate-pulse" />;

  return (
    <Card className="p-3">
      <DataList
        data={rows}
        columns={columns}
        getKey={(row) => row.id}
        empty={
          <EmptyState
            variant="empty"
            title="No agent sessions yet"
            description="Agent runs appear here once any registered agent records a session."
          />
        }
      />
    </Card>
  );
}
