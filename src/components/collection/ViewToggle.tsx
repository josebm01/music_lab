"use client";

import { LayoutGrid, LibraryBig } from "lucide-react";
import type { CollectionView } from "@/lib/collection-view";
import { cn } from "@/lib/utils";

const VIEWS = [
  { value: "covers", label: "Ver portadas", icon: LayoutGrid },
  { value: "spines", label: "Ver lomos", icon: LibraryBig },
] as const;

/** Cambia entre la cuadrícula de portadas y el estante de lomos. */
export function ViewToggle({ view, onChange }: { view: CollectionView; onChange: (view: CollectionView) => void }) {
  return (
    <div role="group" aria-label="Vista de la colección" className="flex h-11 items-center rounded-full border border-line-strong p-1">
      {
        VIEWS.map(({ value, label, icon: Icon }) => {

          const active = view === value;
          
          return (
            <button
              key={value}
              type="button"
              aria-label={label}
              aria-pressed={active}
              onClick={() => onChange(value)}
              className={cn(
                "flex h-full w-11 items-center justify-center rounded-full transition-colors",
                active 
                  ? "bg-ink text-on-ink" 
                  : "text-ink-soft hover:text-ink",
              )}
            >
              <Icon className="size-4.5" aria-hidden />
            </button>
          );
        })
      }
    </div>
  );
}
