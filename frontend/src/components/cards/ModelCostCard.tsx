/**
 * Model/API cost card — sums cost_usd from /api/model-usage/.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { toRows } from "@/lib/toRows";

/** DRF serializes Decimal fields as strings to preserve precision. */
type Usage = { cost_usd: string };

export function ModelCostCard() {
  const { data } = useQuery({
    queryKey: ["model-usage"],
    queryFn: () => api.get("/api/model-usage/"),
  });

  // ─────────────────────────────────────────────
  // Aggregate — sum all cost_usd values across usage rows
  // ─────────────────────────────────────────────
  const total = toRows<Usage>(data).reduce(
    (acc, r) => acc + parseFloat(r.cost_usd || "0"),
    0,
  );

  return (
    <Card>
      <CardHeader><CardTitle>Model Spend</CardTitle></CardHeader>
      <CardContent className="text-3xl font-semibold">
        ${total.toFixed(2)}
      </CardContent>
    </Card>
  );
}
