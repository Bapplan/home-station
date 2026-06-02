/**
 * CommandPalette — cmd+k overlay per Q10.
 *
 * Scope locked in eng review:
 *  - Nav fuzzy search across NAV_GROUPS (Q10 B).
 *  - Backend search results via /api/search/ when the user types > 2
 *    chars (Q10 C).
 *  - A reserved disabled action for "Send to Hermes" so the slot is
 *    visible but inert until the Hermes inbox endpoint ships (Q10 D).
 *
 * Open state is owned here and exposed through usePaletteController so
 * AppShell can wire ⌘K from the Topbar trigger without prop drilling.
 */
import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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
import { NAV_GROUPS, SETTINGS_ITEM } from "./nav-config";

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

  // ─────────────────────────────────────────────
  // Backend search — only fires when the input has substance.
  // Falls back to [] if the endpoint isn't ready yet.
  // ─────────────────────────────────────────────
  const trimmed = query.trim();
  const enabled = open && trimmed.length >= 2;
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

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command palette"
      description="Search routes, knowledge pages, projects."
    >
      <CommandInput
        placeholder="Jump to…  (try a project name, a wiki page, or 'review')"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>No matches.</CommandEmpty>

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

        <CommandSeparator />
        <CommandGroup heading="Actions">
          <CommandItem disabled value="send-to-hermes" onSelect={() => {}}>
            <Send className="size-4" aria-hidden />
            <span>Send to Hermes</span>
            <span className="ml-auto text-xs text-muted-foreground">
              Phase 4
            </span>
          </CommandItem>
        </CommandGroup>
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
