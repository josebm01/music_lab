import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Contenedor de las pantallas con barra inferior: respeta el notch y deja espacio para la barra. */
export function PageContainer({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <main
      className={cn(
        "mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+104px)]",
        className,
      )}
    >
      {children}
    </main>
  );
}
