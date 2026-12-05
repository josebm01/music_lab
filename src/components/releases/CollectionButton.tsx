"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Check, Plus } from "lucide-react";
import { addToCollectionAction, removeFromCollectionAction } from "@/app/releases/[mbid]/actions";

/**
 * Agrega el release a la colección o lo quita (todas sus copias). Va sobre el bloque en vino del detalle.
 * Con `returnTo` (se llegó desde una búsqueda), después de agregar navega ahí para seguir agregando.
 */
export function CollectionButton({
  releaseId,
  inCollection,
  returnTo,
}: {
  releaseId: string;
  inCollection: boolean;
  returnTo?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function add() {
    startTransition(async () => {
      await addToCollectionAction(releaseId);
      if (returnTo) router.push(returnTo);
    });
  }

  if (inCollection) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
        <span className="flex h-11 items-center gap-2 rounded-full border border-on-wine/25 bg-on-wine/10 px-4 text-sm font-semibold">
          <Check className="size-4" aria-hidden />
          En tu colección
        </span>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => removeFromCollectionAction(releaseId))}
          className="h-11 rounded-full px-4 text-sm font-semibold text-on-wine/75 hover:bg-on-wine/10 hover:text-on-wine disabled:opacity-50"
        >
          {pending ? "Quitando…" : "Quitar"}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={add}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-on-wine px-6 font-semibold text-wine hover:opacity-90 disabled:opacity-60 sm:w-fit"
    >
      <Plus className="size-5" aria-hidden />
      {pending ? "Agregando…" : "Agregar a mi colección"}
    </button>
  );
}
