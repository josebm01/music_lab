import type { CollectionEntry } from "@/lib/collection";
import { DiscSpine } from "@/components/collection/DiscSpine";

/** La colección como estante de cajas de CD vistas de lado, sobre fondo oscuro (en claro y en oscuro). */
export function CollectionSpines({ items }: { items: CollectionEntry[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-1.5 gap-y-8 rounded-card bg-[#0e0c0c] px-3 pt-6 pb-8 shadow-card">
      {items.map(({ id, release }, index) => (
        <li key={id}>
          <DiscSpine release={release} index={index} />
        </li>
      ))}
    </ul>
  );
}
