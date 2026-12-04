import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { DiscLogo } from "@/components/shared/DiscLogo";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-5 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="overflow-hidden rounded-[18px]">
          <DiscLogo size={64} />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-serif text-[34px] leading-[1.05] font-medium tracking-[-0.015em]">{APP_NAME}</h1>
          <p className="text-[15px] text-ink-soft">Inicia sesión para ver tu colección.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Suspense>
          <GoogleSignInButton />
        </Suspense>
      </div>
    </main>
  );
}
