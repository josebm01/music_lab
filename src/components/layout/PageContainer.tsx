import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Contenedor de las pantallas. En el celular respeta el notch y deja espacio para la barra inferior; en escritorio
 * (`lg`) no hay barra inferior. `wide` es para pantallas de cuadrícula (la colección); las de lectura o formulario
 * conservan un ancho cómodo.
 */
export function PageContainer({ wide = false, className, children }: { wide?: boolean; className?: string; children: ReactNode }) {
  return (
    <main
      className={cn(
        "mx-auto flex w-full flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+104px)] lg:px-10 lg:pt-10 lg:pb-16",
        wide ? "max-w-3xl lg:max-w-7xl" : "max-w-3xl",
        className,
      )}
    >
      {children}
    </main>
  );
}
