"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { DiscLogo } from "@/components/shared/DiscLogo";
import { APP_NAME } from "@/lib/brand";
import { NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

// Navegación de escritorio (`lg` en adelante); en el celular la hace `BottomNav`.
// Igual que en BottomNav: `usePathname` dentro de Suspense para no bloquear el prerender de rutas dinámicas.
export function Sidebar() {
  return (
    <Suspense fallback={<SidebarPanel pathname={null} />}>
      <CurrentSidebar />
    </Suspense>
  );
}

function CurrentSidebar() {
  const pathname = usePathname();
  if (pathname === "/login") return null;
  return <SidebarPanel pathname={pathname} />;
}

function SidebarPanel({ pathname }: { pathname: string | null }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface px-4 py-8 lg:flex">
      <Link href="/" className="mb-8 flex items-center gap-3 px-3">
        <span className="overflow-hidden rounded-[10px]">
          <DiscLogo size={36} />
        </span>
        <span className="text-lg font-semibold tracking-[-0.01em]">{APP_NAME}</span>
      </Link>

      <nav aria-label="Secciones">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => {
            const active = pathname !== null && isActive(pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-3 rounded-control px-3 text-[15px] font-semibold transition-colors",
                    active ? "bg-accent-soft text-accent-brand" : "text-ink-soft hover:bg-track hover:text-ink",
                  )}
                >
                  <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto">
        <SignOutButton withLabel />
      </div>
    </aside>
  );
}
