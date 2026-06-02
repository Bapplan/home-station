/**
 * ModelsCost — Q12 Cost tab.
 *
 * Top KPIs (total cost + tokens) plus a 30-day cost trend line.
 */
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { useModelsSummary } from "@/lib/api/models-usage";

export function ModelsCost() {
  const { data, isLoading } = useModelsSummary(30);

  if (isLoading) return <Skeleton className="h-64" />;
  if (!data)
    return <p className="text-sm text-rose-400">Failed to load summary.</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Kpi label="Total cost" value={`$${data.total_usd}`} tone="info" />
        <Kpi
          label="Input tokens"
          value={data.total_input_tokens.toLocaleString()}
          tone="idle"
        />
        <Kpi
          label="Output tokens"
          value={data.total_output_tokens.toLocaleString()}
          tone="idle"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            Daily cost ({data.window_days}d)
          </CardTitle>
        </CardHeader>
        <CardContent className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.daily}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} hide />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                formatter={(value) =>
                  typeof value === "number" ? `$${value.toFixed(2)}` : String(value)
                }
                labelFormatter={(label) => String(label)}
              />
              <Line
                type="monotone"
                dataKey="cost_usd"
                stroke="currentColor"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-sm">
          <span>{label}</span>
          <StatusBadge tone={tone}>·</StatusBadge>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-2xl font-semibold">{value}</CardContent>
    </Card>
  );
}
