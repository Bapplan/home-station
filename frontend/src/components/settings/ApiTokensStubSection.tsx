/**
 * ApiTokensStubSection — Q19 carve-out.
 *
 * API tokens become real when Phase 12.3 ships a DRF token auth class.
 * Until then this is an explicit "coming soon" panel so the shape of
 * the page is visible without misleading the user into thinking the
 * feature works.
 */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Construction } from "lucide-react";
import { SPEC_PHASES } from "@/lib/spec-phases";

const TOKEN_PHASE = {
  number: 12,
  title: "Auth & API tokens",
  features: [
    "Mint scoped tokens (read-only / read+write)",
    "Show token once on creation, hash-store after",
    "List active tokens + revoke",
  ],
};

// Defensive: if the spec-phases registry ever grows a "tokens" entry,
// prefer that over the local stub data above.
const phase =
  (SPEC_PHASES as Record<string, { number: number; title: string; features: string[] }>)
    .tokens ?? TOKEN_PHASE;

export function ApiTokensStubSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Construction className="size-4 text-muted-foreground" aria-hidden />
          API tokens
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p className="text-muted-foreground">
          Not yet wired. Lands with Phase {phase.number}.
        </p>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {phase.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <span className="mt-1 size-1 rounded-full bg-muted-foreground" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          Spec → Phase {phase.number} ({phase.title})
        </p>
      </CardContent>
    </Card>
  );
}
