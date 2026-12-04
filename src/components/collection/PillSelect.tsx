import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * `<select>` nativo con forma de píldora, para los controles de la colección. En el celular abre el selector del
 * sistema. Se pinta en negro cuando `active` (valor distinto del predeterminado), como los filtros de formato.
 */
export function PillSelect<T extends string>({
  label,
  icon: Icon,
  value,
  options,
  active,
  onChange,
}: {
  /** Nombre accesible del control. */
  label: string;
  icon: LucideIcon;
  value: T;
  /** `hidden`: solo se muestra cuando es el valor actual (una etiqueta), no se puede elegir. */
  options: { value: T; label: string; hidden?: boolean }[];
  active: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <label className="relative flex h-11 min-w-0 items-center">
      <span className="sr-only">{label}</span>
      <Icon
        className={cn("pointer-events-none absolute left-3 size-4", active ? "text-on-ink/80" : "text-ink-soft")}
        aria-hidden
      />
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className={cn(
          // `field-sizing-content`: mide lo que dice la opción elegida, no la más larga (donde el navegador lo soporta).
          "h-9 max-w-48 min-w-0 appearance-none truncate rounded-full field-sizing-content border pr-4 pl-9 text-sm font-semibold transition-colors",
          active ? "border-ink bg-ink text-on-ink" : "border-line-strong bg-transparent text-ink hover:bg-track",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} hidden={option.hidden} disabled={option.hidden}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
