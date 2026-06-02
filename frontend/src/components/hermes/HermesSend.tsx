/**
 * HermesSend — Q12 Send tab + Q5 one-way command bus.
 *
 * Simple form: prompt textarea + kind toggle (task/ask) + optional tag
 * input. Submitting writes a JSON payload to HERMES_INBOX_PATH via
 * POST /api/hermes/send/. The dashboard does not wait for a reply —
 * Hermes responds through the vault inbox or the review queue, both of
 * which surface elsewhere in the dashboard.
 */
import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { useSendToHermes } from "@/lib/api/hermes";

type Kind = "task" | "ask";

export function HermesSend() {
  const [prompt, setPrompt] = useState("");
  const [kind, setKind] = useState<Kind>("task");
  const [tagsRaw, setTagsRaw] = useState("");
  const send = useSendToHermes();

  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  function submit() {
    if (!prompt.trim()) return;
    send.mutate(
      { prompt: prompt.trim(), kind, tags },
      {
        onSuccess: () => {
          toast.success("Queued for Hermes");
          setPrompt("");
          setTagsRaw("");
        },
        onError: (err) =>
          toast.error(`Send failed: ${(err as Error).message}`),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Send className="size-4" aria-hidden />
          Send to Hermes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Writes a JSON payload to{" "}
          <code>~/.hermes/inbox/</code>. Hermes watches the inbox and
          responds via the vault inbox or the review queue — the
          dashboard never reads internal Hermes state back through this
          channel.
        </p>

        <Textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="What should Hermes do?"
          rows={5}
          className="min-h-[120px]"
        />

        <div className="flex flex-wrap items-center gap-2">
          <KindToggle value={kind} onChange={setKind} />
          <Input
            value={tagsRaw}
            onChange={(event) => setTagsRaw(event.target.value)}
            placeholder="tags (comma-separated)"
            className="h-8 max-w-xs"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          {send.isError ? (
            <StatusBadge tone="down">failed</StatusBadge>
          ) : null}
          <Button
            onClick={submit}
            disabled={!prompt.trim() || send.isPending}
          >
            <Send className="size-3.5" aria-hidden /> Queue
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function KindToggle({
  value,
  onChange,
}: {
  value: Kind;
  onChange: (next: Kind) => void;
}) {
  return (
    <div className="inline-flex rounded-md border bg-muted/30 p-0.5 text-xs">
      {(["task", "ask"] as Kind[]).map((kind) => (
        <button
          key={kind}
          type="button"
          onClick={() => onChange(kind)}
          className={
            value === kind
              ? "rounded bg-background px-2 py-1 font-medium shadow-sm"
              : "rounded px-2 py-1 text-muted-foreground"
          }
        >
          {kind}
        </button>
      ))}
    </div>
  );
}
