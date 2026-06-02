/**
 * StatusBadge — tinted chip per Q17.
 *
 * Accepts either a raw `tone` ("ok"|"warn"|"down"|"info"|"idle") or any
 * domain alias listed in lib/status.ts (e.g. "healthy", "approved",
 * "stale"). Maps to the chip Tailwind classes.
 */
import { resolveTone, STATUS_CHIP, type StatusTone } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

type StatusBadgeProps = {
  tone: string | StatusTone;
  children: ReactNode;
  className?: string;
};

export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  const resolved = resolveTone(tone);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium",
        STATUS_CHIP[resolved],
        className,
      )}
      data-tone={resolved}
    >
      {children}
    </span>
  );
}
