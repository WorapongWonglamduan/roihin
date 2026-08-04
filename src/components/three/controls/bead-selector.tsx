"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface BeadSelectorProps {
  beads: { id: string; color: string }[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
}

/**
 * Horizontal strip of per-position chips, one per bead — gives touch/mobile users (and anyone
 * who doesn't want to fiddle with orbit-drag-vs-click) a reliable way to pick a bead position,
 * independent of the 3D canvas. Clicking a bead directly in the canvas drives the same
 * `selectedIndex`/`onSelect` pair, so both entry points share one "currently editing" concept.
 */
export function BeadSelector({ beads, selectedIndex, onSelect }: BeadSelectorProps) {
  const t = useTranslations("configurator");

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1">
      {beads.map((bead, index) => (
        <button
          key={index}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={t("beadPosition", { index: index + 1 })}
          aria-pressed={selectedIndex === index}
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-full text-[10px] font-medium text-white ring-2 ring-offset-2 ring-offset-background transition-all",
            selectedIndex === index ? "scale-110 ring-foreground" : "ring-transparent hover:ring-border",
          )}
          style={{ backgroundColor: bead.color }}
        >
          {index + 1}
        </button>
      ))}
    </div>
  );
}
