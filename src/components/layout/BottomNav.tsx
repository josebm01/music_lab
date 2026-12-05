"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

// `usePathname` va dentro de Suspense para no bloquear el prerender de rutas dinámicas (/releases/[mbid]).
// Mientras tanto se muestra la barra sin pestaña activa. En escritorio (`lg`) la reemplaza `Sidebar`.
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
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto flex max-w-md">
        {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => {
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
