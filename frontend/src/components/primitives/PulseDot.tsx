/**
 * PulseDot — solid status dot.
 *
 * Per Q14: pulse animation ONLY on the "ok" tone. Alerts (warn/down)
 * stay static so the eye reads them as urgent, not as ambient motion.
 */
import { resolveTone, STATUS_DOT, type StatusTone } from "@/lib/status";
import { cn } from "@/lib/utils";

type PulseDotProps = {
  tone: string | StatusTone;
  className?: string;
  /** Override the default pulse-on-green rule. Mostly useful for tests. */
  forcePulse?: boolean;
};

export function PulseDot({ tone, className, forcePulse }: PulseDotProps) {
  const resolved = resolveTone(tone);
  const shouldPulse = forcePulse ?? resolved === "ok";
  return (
    <span
      role="status"
      aria-label={`status: ${resolved}`}
      className={cn("relative inline-flex size-2.5", className)}
      data-tone={resolved}
    >
      {shouldPulse ? (
        <span
          aria-hidden
          className={cn(
            "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
            STATUS_DOT[resolved],
          )}
        />
      ) : null}
      <span
        aria-hidden
        className={cn(
          "relative inline-flex size-2.5 rounded-full",
          STATUS_DOT[resolved],
        )}
      />
    </span>
  );
}
