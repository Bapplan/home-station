/**
 * HermesSkills — Q12 Skills tab.
 *
 * Lists installed Hermes skills with their description. Skills are
 * static enough that we don't poll.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/primitives/EmptyState";
import { useHermesSkills, type HermesSkill } from "@/lib/api/hermes";

export function HermesSkills() {
  const { data, isLoading } = useHermesSkills();
  const skills = data ?? [];

  if (isLoading) return <Card className="h-32 animate-pulse" />;

  if (skills.length === 0) {
    return (
      <EmptyState
        variant="empty"
        title="No Hermes skills installed"
        description="Skills picked up from skills.json show up here. Empty file or missing mount returns []."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {skills.map((skill: HermesSkill, idx) => (
        <Card key={(skill.id as string | undefined) ?? idx}>
          <CardHeader>
            <CardTitle className="text-sm">
              {(skill.name as string | undefined) ?? "(unnamed)"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {(skill.description as string | undefined) ?? "No description."}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
