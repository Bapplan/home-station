/**
 * SchedulesSection — list scanner schedules with editable intervals.
 *
 * Each row has an inline minutes input + Save button. Save triggers a
 * PATCH mutation and invalidates the schedules query on success.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { EmptyState } from "@/components/primitives/EmptyState";
import { useSchedules, useUpdateSchedule, type Schedule } from "@/lib/api/settings";

export function SchedulesSection() {
  const { data, isLoading } = useSchedules();
  const rows = data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Scanner schedules</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Background workers (knowledge indexer, repo scanner, service
          checker) run on these intervals via django-q2. Edit minutes
          inline; range 1–1440.
        </p>

        {isLoading ? (
          <Skeleton className="h-20" />
        ) : rows.length === 0 ? (
          <EmptyState
            variant="empty"
            title="No schedules registered"
            description="Run `just manage setup_schedules` to register MVP scanners."
          />
        ) : (
          <ul className="space-y-2">
            {rows.map((row) => (
              <ScheduleRow key={row.name} row={row} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ScheduleRow({ row }: { row: Schedule }) {
  const [minutes, setMinutes] = useState(String(row.minutes));
  useEffect(() => setMinutes(String(row.minutes)), [row.minutes]);

  const update = useUpdateSchedule();
  const dirty = String(row.minutes) !== minutes;
  const parsed = Number(minutes);
  const invalid = !Number.isFinite(parsed) || parsed < 1 || parsed > 1440;

  function save() {
    if (!dirty || invalid) return;
    update.mutate(
      { name: row.name, minutes: parsed },
      {
        onSuccess: () => toast.success(`Updated ${row.name}`),
        onError: (err) =>
          toast.error(`Save failed: ${(err as Error).message}`),
      },
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-3 rounded border bg-muted/20 p-3 text-sm">
      <div className="min-w-0 flex-1">
        <div className="font-medium">{row.name}</div>
        <code className="text-xs text-muted-foreground">{row.func}</code>
      </div>
      <div className="flex items-center gap-2">
        <Input
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
          className="h-8 w-20 font-mono text-sm"
          aria-label={`Minutes for ${row.name}`}
        />
        <span className="text-xs text-muted-foreground">min</span>
        <Button
          size="sm"
          variant="outline"
          onClick={save}
          disabled={!dirty || invalid || update.isPending}
        >
          Save
        </Button>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <StatusBadge tone="info">
          next <RelativeTime date={row.next_run} />
        </StatusBadge>
      </div>
    </li>
  );
}
