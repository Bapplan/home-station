/**
 * Error boundaries for the shell — three tiers per redesign-spec D6.
 *
 *  - RootErrorScreen     → full-page fallback for catastrophic errors.
 *  - RouteErrorScreen    → per-route fallback that keeps sidebar + topbar.
 *  - CardErrorBoundary   → wrapper used inside pages so one bad card
 *                          does not blank the others.
 *
 * Root + Route fallbacks plug into TanStack Router's `errorComponent`;
 * CardErrorBoundary is a class component since React still requires a
 * class for the static `getDerivedStateFromError` API.
 */
import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type RouteErrorProps = {
  error?: unknown;
  reset?: () => void;
};

// ─────────────────────────────────────────────
// Root — used when the shell itself failed to render
// ─────────────────────────────────────────────
export function RootErrorScreen({ error, reset }: RouteErrorProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <AlertTriangle className="size-8 text-rose-400" aria-hidden />
      <div>
        <h1 className="text-lg font-semibold">Something broke loading the shell.</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatError(error)}
        </p>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => window.location.assign("/")}>Go home</Button>
        {reset ? (
          <Button variant="outline" onClick={reset}>
            <RefreshCw className="mr-1.5 size-3.5" aria-hidden /> Retry
          </Button>
        ) : null}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Route — keeps the shell, replaces the page content
// ─────────────────────────────────────────────
export function RouteErrorScreen({ error, reset }: RouteErrorProps) {
  return (
    <Card className="border-rose-500/20 bg-rose-500/5">
      <CardContent className="flex items-start gap-3 p-4">
        <AlertTriangle className="mt-0.5 size-4 text-rose-400" aria-hidden />
        <div className="flex-1">
          <h3 className="text-sm font-medium">This page failed to load.</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatError(error)}
          </p>
        </div>
        {reset ? (
          <Button size="sm" variant="outline" onClick={reset}>
            Retry
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────
// Card boundary — wraps individual home cards
// ─────────────────────────────────────────────
type CardErrorBoundaryProps = {
  children: ReactNode;
  label?: string;
};

type CardErrorBoundaryState = {
  error: Error | null;
};

export class CardErrorBoundary extends Component<
  CardErrorBoundaryProps,
  CardErrorBoundaryState
> {
  state: CardErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): CardErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error("CardErrorBoundary caught:", error, info);
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Card className="border-rose-500/20 bg-rose-500/5">
        <CardContent className="flex items-center justify-between gap-3 p-4 text-sm">
          <div>
            <p className="font-medium">
              {this.props.label ?? "Card"} failed to load.
            </p>
            <p className="text-xs text-muted-foreground">
              {this.state.error.message || "Unknown error"}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={this.reset}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }
}

function formatError(error: unknown): string {
  if (!error) return "No further detail.";
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Unknown error.";
}
