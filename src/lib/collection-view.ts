// Vista de la colección (portadas o lomos), guardada en el navegador. Solo para Client Components.
import { useCallback, useSyncExternalStore } from "react";

export type CollectionView = "covers" | "spines";

const STORAGE_KEY = "mis-discos:collection-view";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readView(): CollectionView {
  try {
    return localStorage.getItem(STORAGE_KEY) === "spines" ? "spines" : "covers";
  } catch {
    return "covers";
  }
}

/**
 * Vista elegida y cómo cambiarla. En el servidor y al hidratar siempre es "covers" (la predeterminada); la guardada
 * se aplica justo después, así que no hay diferencias de hidratación.
 */
export function useCollectionView() {
  const view = useSyncExternalStore(subscribe, readView, () => "covers" as const);
  const setView = useCallback((next: CollectionView) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sin almacenamiento (modo privado): la vista dura lo que la pestaña.
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [view, setView] as const;
}
