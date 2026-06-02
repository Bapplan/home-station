/**
 * AgentsRoster — Q12 Roster tab.
 *
 * Card grid of local agents (Hermes, Claude Code, Codex, Windsurf,
 * Cursor, custom). Each card surfaces the agent type as a tinted chip
 * and shows the description from the registry.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { EmptyState } from "@/components/primitives/EmptyState";
import { useAgents, type Agent } from "@/lib/api/agents";

export function AgentsRoster() {
  const { data, isLoading } = useAgents();
  const agents = data ?? [];

  if (isLoading) return <Skeleton className="h-48" />;

  if (agents.length === 0) {
    return (
      <EmptyState
        variant="empty"
        title="No agents registered"
        description="Agents picked up via the registry (Hermes, Claude Code, Codex, …) will appear here."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {agents.map((agent: Agent) => (
        <Card key={agent.id}>
          <CardHeader className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-sm">
              <span className="font-medium">{agent.name}</span>
              <StatusBadge tone="info">{agent.agent_type}</StatusBadge>
            </CardTitle>
            <code className="text-xs text-muted-foreground">{agent.slug}</code>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {agent.description || "No description."}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
