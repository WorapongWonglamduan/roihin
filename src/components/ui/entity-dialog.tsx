"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EntityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  // Overrides DialogContent's default `sm:max-w-sm` — needed for dialogs with more than a
  // couple of fields (e.g. a form plus a history list below it), so they get a wider footprint
  // than the default confirm-dialog size. Height/scrolling is handled below, not by this prop.
  contentClassName?: string;
}

// DialogContent is laid out as a 3-row grid (header / body / footer, auto-1fr-auto) capped at
// max-h-[85vh] — the header and footer are genuinely outside the scroll region (not just
// visually "stuck" via position:sticky), so only the middle `children` scrolls. This is what
// keeps a dialog's title and Cancel/Save buttons in view no matter how long the body gets (a
// long permission checkbox grid, a form plus a movement-history table, etc.) — every dialog
// built on EntityDialog/EntityFormDialog gets this for free, nothing for callers to opt into.
export function EntityDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  contentClassName,
}: EntityDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("grid max-h-[85vh] grid-rows-[auto_1fr_auto]", contentClassName)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {/* min-h-0 lets this row actually shrink within its 1fr track instead of forcing the
            grid taller; min-w-0 stops wide content (e.g. a table) from forcing it wider — both
            are the standard fix for grid/flex children ignoring their container's constraints. */}
        <div className="min-h-0 min-w-0 overflow-y-auto pr-1">{children}</div>
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
