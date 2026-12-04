"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Library, ScanBarcode } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Colección", icon: Library, isActive: (path: string) => path === "/" || path.startsWith("/releases") },
  { href: "/scan", label: "Escanear", icon: ScanBarcode, isActive: (path: string) => path === "/scan" },
];

// `usePathname` va dentro de Suspense para no bloquear el prerender de rutas dinámicas (/releases/[mbid]).
// Mientras tanto se muestra la barra sin pestaña activa.
export function BottomNav() {
  return (
    <Suspense fallback={<BottomNavBar pathname={null} />}>
      <CurrentBottomNav />
    </Suspense>
  );
}

function CurrentBottomNav() {
  const pathname = usePathname();
  if (pathname === "/login") return null;
  return <BottomNavBar pathname={pathname} />;
}

function BottomNavBar({ pathname }: { pathname: string | null }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex max-w-md">
        {ITEMS.map(({ href, label, icon: Icon, isActive }) => {
          const active = pathname !== null && isActive(pathname);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold",
                  active ? "text-accent-brand" : "text-ink-soft hover:text-ink",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
