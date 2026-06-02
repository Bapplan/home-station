/**
 * ReviewSheet — Q16 triage sheet.
 *
 * Right-side Sheet showing one review item with:
 *  - source: type + (if present) source agent + source_path
 *  - body (diff preview or proposal text rendered as preformatted text)
 *  - frontmatter / metadata block
 *  - approve / reject buttons (approve goes through AlertDialog confirm)
 *
 * Mutations come from review.ts; toast confirmations + auto-advance to
 * the next item are owned by the parent so the sheet stays focused on
 * "show + decide".
 */
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusBadge } from "@/components/primitives/StatusBadge";
import { RelativeTime } from "@/components/primitives/RelativeTime";
import { PRIORITY_TONE, type Priority } from "@/lib/status";
import type { ReviewItem } from "@/lib/api/review";

type ReviewSheetProps = {
  item: ReviewItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  /** Disabled-during-mutation flag from the caller. */
  pending?: boolean;
};

export function ReviewSheet({
  item,
  open,
  onOpenChange,
  onApprove,
  onReject,
  pending,
}: ReviewSheetProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Close confirm when the sheet closes or item changes
  useEffect(() => {
    setConfirmOpen(false);
  }, [item?.id, open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full max-w-xl flex-col">
        {item ? (
          <>
            <SheetHeader>
              <SheetTitle className="text-base">{item.title}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="info">{item.item_type}</StatusBadge>
                <StatusBadge tone={PRIORITY_TONE[item.priority as Priority]}>
                  {item.priority}
                </StatusBadge>
                <StatusBadge tone={item.status}>{item.status}</StatusBadge>
                <span className="text-xs text-muted-foreground">
                  created <RelativeTime date={item.created_at} />
                </span>
              </SheetDescription>
            </SheetHeader>

            {item.source_path ? (
              <div className="mt-3 text-xs">
                <span className="text-muted-foreground">source: </span>
                <code>{item.source_path}</code>
              </div>
            ) : null}

            {item.dedupe_key ? (
              <div className="text-xs">
                <span className="text-muted-foreground">dedupe: </span>
                <code>{item.dedupe_key}</code>
              </div>
            ) : null}

            <div className="mt-3 flex-1 overflow-auto rounded border bg-muted/30 p-3">
              {item.body ? (
                <pre className="whitespace-pre-wrap break-words text-xs">
                  {item.body}
                </pre>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No proposal body. Use the source path to inspect manually.
                </p>
              )}
            </div>

            {Object.keys(item.metadata ?? {}).length > 0 ? (
              <details className="mt-3 text-xs">
                <summary className="cursor-pointer text-muted-foreground">
                  metadata
                </summary>
                <pre className="mt-1 overflow-auto rounded bg-muted/40 p-2 text-[11px]">
                  {JSON.stringify(item.metadata, null, 2)}
                </pre>
              </details>
            ) : null}

            <footer className="mt-4 flex items-center justify-end gap-2 border-t pt-3">
              <Button
                variant="outline"
                onClick={() => onReject(item.id)}
                disabled={pending || item.status !== "open"}
              >
                <X className="size-4" aria-hidden /> Reject
              </Button>
              <Button
                onClick={() => setConfirmOpen(true)}
                disabled={pending || item.status !== "open"}
              >
                <Check className="size-4" aria-hidden /> Approve
              </Button>
            </footer>

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Approve this review item?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Approving sends "{item.title}" into the vault inbox for
                    merging. This is the only write path into the Knowledge
                    Vault — verify the diff above before continuing.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      onApprove(item.id);
                      setConfirmOpen(false);
                    }}
                  >
                    Approve
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
