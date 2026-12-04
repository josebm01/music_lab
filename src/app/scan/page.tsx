import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/PageContainer";
import { ScanFlow } from "@/components/scan/ScanFlow";

export const metadata: Metadata = { title: "Escanear" };

// Sin datos del servidor: la sesión la revisa el proxy y la búsqueda, /api/lookup.
export default function ScanPage() {
  return (
    <PageContainer>
      <header>
        <h1 className="font-serif text-[34px] leading-[1.05] font-medium tracking-[-0.015em]">Escanear disco</h1>
      </header>
      <ScanFlow />
    </PageContainer>
  );
}
