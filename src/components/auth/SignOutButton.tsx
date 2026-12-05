"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

/** Ícono solo (encabezado en el celular) o con texto (`withLabel`, barra lateral de escritorio). */
export function SignOutButton({ withLabel = false }: { withLabel?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    await authClient.signOut();
    router.replace("/login");
  }

  if (withLabel) {
    return (
      <button
        type="button"
        onClick={signOut}
        disabled={pending}
        className="flex h-11 w-full items-center gap-3 rounded-control px-3 text-[15px] font-semibold text-ink-soft hover:bg-track hover:text-ink disabled:opacity-50"
      >
        <LogOut className="size-5" strokeWidth={1.75} aria-hidden />
        {pending ? "Cerrando sesión…" : "Cerrar sesión"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      aria-label="Cerrar sesión"
      className="flex size-11 items-center justify-center rounded-full text-ink-soft hover:bg-track hover:text-ink disabled:opacity-50"
    >
      <LogOut className="size-5" aria-hidden />
    </button>
  );
}
