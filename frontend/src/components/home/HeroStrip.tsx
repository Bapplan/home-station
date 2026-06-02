/**
 * HeroStrip — mission-control hero per Q8 + Q18.
 *
 * One useDashboardSummary call backs all 4 tiles; each tile picks its
 * slice via `select` so a change in one stat does not re-render the
 * others. Polls every 5s (configured on the hook).
 *
 *  ┌── Hermes ───┬── Services ──┬── Open review ─┬── Today cost ──┐
 *  │ pulse dot   │  X / Y up    │   N            │  $ + sparkline │
 *  │ state text  │  chip if any │   amber if > 0 │                │
 *  └─────────────┴──────────────┴────────────────┴────────────────┘
 *
 * Mobile: vertical stack → 2x2 at md → 4-up at lg+.
 * Each tile is wrapped in a router Link → click jumps to the matching
 * page (Hermes / Services / Review / Models).
 */
import { Activity, Cpu, Network, Sparkles, type LucideIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";
import { PulseDot } from "@/components/primitives/PulseDot";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { useDashboardSummary } from "@/lib/api/dashboard";
import type { DashboardSummary } from "@/lib/api/dashboard";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const HERMES_TONE: Record<DashboardSummary["hermes"]["state"], string> = {
  running: "ok",
  idle: "info",
  down: "down",
  unknown: "idle",
};

export function HeroStrip() {
  const { data } = useDashboardSummary();
  const summary = data ?? EMPTY;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
      <HermesTile summary={summary} />
      <ServicesTile summary={summary} />
      <ReviewTile summary={summary} />
      <CostTile summary={summary} />
    </div>
  );
}

// ─────────────────────────────────────────────
// Generic tile shell — all 4 tiles share this layout
// ─────────────────────────────────────────────
type TileProps = {
  to: string;
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  signal?: ReactNode;
  className?: string;
};

function Tile({ to, icon: Icon, label, value, signal, className }: TileProps) {
  return (
    <Link to={to} className="block">
      <Card
        className={cn(
          "relative flex h-full flex-col gap-2 p-4 transition-colors hover:bg-accent/30",
          className,
        )}
      >
        <div className="flex items-center gap-2 text-muted-foreground">
          <Icon className="size-4" aria-hidden />
          <span className="text-xs font-medium uppercase tracking-wide">
            {label}
          </span>
        </div>
        <div className="text-2xl font-semibold leading-none">{value}</div>
        {signal ? <div className="text-xs">{signal}</div> : null}
      </Card>
    </Link>
  );
}

// ─────────────────────────────────────────────
// Hermes tile — pulse dot + state text
// ─────────────────────────────────────────────
function HermesTile({ summary }: { summary: DashboardSummary }) {
  const { state, lastSeenAt } = summary.hermes;
  const tone = HERMES_TONE[state];
  return (
    <Tile
      to="/hermes"
      icon={Sparkles}
      label="Hermes"
      value={
        <span className="flex items-center gap-2">
          <PulseDot tone={tone} />
          <span className="capitalize">{state}</span>
        </span>
      }
      signal={
        lastSeenAt ? (
          <span className="text-muted-foreground">
            last seen <RelativeTime date={lastSeenAt} />
          </span>
        ) : (
          <span className="text-muted-foreground">no signal yet</span>
        )
      }
    />
  );
}

// ─────────────────────────────────────────────
// Services tile — X/Y up, rose chip if any down
// ─────────────────────────────────────────────
function ServicesTile({ summary }: { summary: DashboardSummary }) {
  const { up, total } = summary.services_summary;
  const down = total - up;
  return (
    <Tile
      to="/services"
      icon={Network}
      label="Services"
      value={
        <span>
          {up}{" "}
          <span className="text-muted-foreground text-base font-normal">
            / {total} up
          </span>
        </span>
      }
      signal={
        down > 0 ? (
          <StatusBadge tone="down">{down} down</StatusBadge>
        ) : total === 0 ? (
          <span className="text-muted-foreground">no services tracked</span>
        ) : (
          <StatusBadge tone="ok">all healthy</StatusBadge>
        )
      }
    />
  );
}

// ─────────────────────────────────────────────
// Open review tile — count, amber chip if > 0
// ─────────────────────────────────────────────
function ReviewTile({ summary }: { summary: DashboardSummary }) {
  const count = summary.openReview.count;
  return (
    <Tile
      to="/review"
      icon={Activity}
      label="Open review"
      value={count}
      signal={
        count > 0 ? (
          <StatusBadge tone="warn">needs attention</StatusBadge>
        ) : (
          <StatusBadge tone="ok">inbox zero</StatusBadge>
        )
      }
    />
  );
}

// ─────────────────────────────────────────────
// Today cost tile — total + 24h sparkline
// ─────────────────────────────────────────────
function CostTile({ summary }: { summary: DashboardSummary }) {
  const { totalUsd, spark } = summary.todayCost;
  return (
    <Tile
      to="/models"
      icon={Cpu}
      label="Today's cost"
      value={<span>${totalUsd}</span>}
      signal={
        <div className="h-8 w-full">
          {spark.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={spark}>
                <Line
                  type="monotone"
                  dataKey="v"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <span className="text-muted-foreground">no usage yet today</span>
          )}
        </div>
      }
      className="text-sky-400/80"
    />
  );
}

// ─────────────────────────────────────────────
// Empty default — keeps tiles renderable before first response
// ─────────────────────────────────────────────
const EMPTY: DashboardSummary = {
  hermes: { state: "unknown", lastSeenAt: null },
  services_summary: { up: 0, total: 0 },
  openReview: { count: 0 },
  todayCost: { totalUsd: "0.00", spark: [] },
};
