/**
 * CommandPalette — cmd+k overlay per Q10.
 *
 * Three modes share one input:
 *  - Nav mode (default): fuzzy filter over NAV_GROUPS routes.
 *  - Search mode (query ≥ 2 chars): hits /api/search/ for content results.
 *  - Hermes-dispatch mode (Q10 D): prefix with `> ` to switch the
 *    palette into Send-to-Hermes mode. Enter dispatches the prompt to
 *    /api/hermes/send/ (the narrow :rw inbox mount).
 *
 * Open state is owned here and exposed through usePaletteController so
 * AppShell can wire ⌘K from the Topbar trigger without prop drilling.
 */
import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/api/query-keys";
import { useSendToHermes } from "@/lib/api/hermes";
import { NAV_GROUPS, SETTINGS_ITEM } from "./nav-config";

const HERMES_PREFIX = "> ";

type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type SearchHit = {
  kind: "project" | "page" | "document" | "agent" | "review";
  id: string;
  title: string;
  url: string;
  excerpt?: string;
};

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const send = useSendToHermes();

  // ─────────────────────────────────────────────
  // Hermes-dispatch mode (Q10 D)
  // ─────────────────────────────────────────────
  const isHermesMode = query.startsWith(HERMES_PREFIX);
  const hermesPrompt = isHermesMode ? query.slice(HERMES_PREFIX.length).trim() : "";

  // ─────────────────────────────────────────────
  // Backend search — only fires when the input has substance and we're
  // not in Hermes-dispatch mode. Falls back to [] if the endpoint isn't
  // ready yet.
  // ─────────────────────────────────────────────
  const trimmed = query.trim();
  const enabled = open && !isHermesMode && trimmed.length >= 2;
  const { data: hits = [] } = useQuery({
    queryKey: queryKeys.search.query(trimmed),
    queryFn: async (): Promise<SearchHit[]> => {
      try {
        const res = (await api.get(
          `/api/search/?q=${encodeURIComponent(trimmed)}` as never,
        )) as { results?: SearchHit[] } | SearchHit[] | null;
        if (Array.isArray(res)) return res;
        return res?.results ?? [];
      } catch {
        return [];
      }
    },
    enabled,
    staleTime: 15_000,
  });

  function go(to: string) {
    onOpenChange(false);
    setQuery("");
    navigate({ to });
  }

  function dispatchHermes() {
    if (!hermesPrompt) return;
    send.mutate(
      { prompt: hermesPrompt, kind: "task" },
      {
        onSuccess: () => {
          toast.success("Queued for Hermes");
          onOpenChange(false);
          setQuery("");
        },
        onError: (err) =>
          toast.error(`Hermes send failed: ${(err as Error).message}`),
      },
    );
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command palette"
      description="Search routes, knowledge pages, projects, or prefix with > to send to Hermes."
    >
      <CommandInput
        placeholder="Jump to…  (try a project, a wiki page, 'review', or '> remind me to…')"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>No matches.</CommandEmpty>

        {isHermesMode ? (
          <CommandGroup heading="Send to Hermes">
            <CommandItem
              value={`hermes-dispatch ${hermesPrompt}`}
              onSelect={dispatchHermes}
              disabled={!hermesPrompt || send.isPending}
            >
              <Send className="size-4" aria-hidden />
              <span className="truncate">
                {hermesPrompt || "(type a prompt after > )"}
              </span>
              <span className="ml-auto text-xs text-muted-foreground">
                {send.isPending ? "sending…" : "enter to send"}
              </span>
            </CommandItem>
          </CommandGroup>
        ) : (
          <>
            {NAV_GROUPS.map((group) => (
              <CommandGroup key={group.label} heading={group.label}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <CommandItem
                      key={item.to}
                      value={[item.label, ...(item.keywords ?? [])].join(" ")}
                      onSelect={() => go(item.to)}
                    >
                      <Icon className="size-4" aria-hidden />
                      <span>{item.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ))}

            <CommandGroup heading="Settings">
              <CommandItem
                value={SETTINGS_ITEM.label}
                onSelect={() => go(SETTINGS_ITEM.to)}
              >
                <SETTINGS_ITEM.icon className="size-4" aria-hidden />
                <span>{SETTINGS_ITEM.label}</span>
              </CommandItem>
            </CommandGroup>

            {hits.length > 0 ? (
              <>
                <CommandSeparator />
                <CommandGroup heading="Search results">
                  {hits.map((hit) => (
                    <CommandItem
                      key={`${hit.kind}-${hit.id}`}
                      value={`${hit.title} ${hit.excerpt ?? ""}`}
                      onSelect={() => go(hit.url)}
                    >
                      <span className="truncate">{hit.title}</span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {hit.kind}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            ) : null}
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}

// ─────────────────────────────────────────────
// usePaletteController — owns open state + cmd+k binding
// ─────────────────────────────────────────────
export function usePaletteController() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const isMac = navigator.platform.toUpperCase().includes("MAC");
      const modifier = isMac ? event.metaKey : event.ctrlKey;
      if (modifier && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return { open, setOpen };
}
