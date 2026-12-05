import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** Enlace "‹ Sección" arriba de una pantalla de detalle. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-2 flex h-11 w-fit items-center gap-1 rounded-control px-2 text-sm font-semibold text-ink-soft hover:text-ink"
    >
      <ChevronLeft className="size-5" aria-hidden />
      {label}
    </Link>
  );
}
