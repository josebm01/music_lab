"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    await authClient.signOut();
    router.replace("/login");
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
