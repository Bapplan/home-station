/**
 * Settings API hooks (Q19).
 *
 * Schedules:
 *  - useSchedules listing scanner schedules
 *  - useUpdateSchedule mutation that PATCHes a single row's minutes
 * Mounts:
 *  - useMounts read-only mount paths display
 * About:
 *  - useAbout — version, commit, debug, link map
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "./client";

export type Schedule = {
  name: string;
  func: string;
  schedule_type: string;
  minutes: number;
  repeats: number;
  next_run: string | null;
};

export type Mount = {
  label: string;
  env: string;
  path: string;
  mode: "ro" | "rw";
  exists: boolean;
};

export type About = {
  version: string;
  title: string;
  commit: string | null;
  debug: boolean;
  links: Record<string, string>;
};

// ─────────────────────────────────────────────
// Schedules
// ─────────────────────────────────────────────

export function useSchedules() {
  return useQuery({
    queryKey: ["settings", "schedules"],
    queryFn: async () => {
      const raw = (await api.get("/api/settings/schedules/" as never)) as {
        results?: Schedule[];
      };
      return raw.results ?? [];
    },
  });
}

export function useUpdateSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ name, minutes }: { name: string; minutes: number }) =>
      api.patch(
        `/api/settings/schedules/${encodeURIComponent(name)}/` as never,
        { minutes },
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings", "schedules"] });
    },
  });
}

// ─────────────────────────────────────────────
// Mounts
// ─────────────────────────────────────────────

export function useMounts() {
  return useQuery({
    queryKey: ["settings", "mounts"],
    queryFn: async () => {
      const raw = (await api.get("/api/settings/mounts/" as never)) as {
        results?: Mount[];
      };
      return raw.results ?? [];
    },
  });
}

// ─────────────────────────────────────────────
// About
// ─────────────────────────────────────────────

export function useAbout() {
  return useQuery({
    queryKey: ["settings", "about"],
    queryFn: () => api.get("/api/settings/about/" as never) as Promise<About>,
  });
}
