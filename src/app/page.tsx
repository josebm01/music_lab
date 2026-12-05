import Link from "next/link";
import { Suspense } from "react";
import { ScanBarcode } from "lucide-react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { CollectionGrid } from "@/components/collection/CollectionGrid";
import { CollectionStats } from "@/components/collection/CollectionStats";
import { FeaturedRelease } from "@/components/collection/FeaturedRelease";
import { PageContainer } from "@/components/layout/PageContainer";
import { requireUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { listCollection } from "@/lib/collection";

export default function CollectionPage() {
  return (
    <PageContainer wide>
      {/* En escritorio la marca y "Cerrar sesión" están en la barra lateral. */}
      <header className="-mb-2 flex items-center justify-between gap-4 lg:hidden">
        <p className="text-xs font-semibold tracking-[0.18em] text-ink-soft uppercase">{APP_NAME}</p>
        <SignOutButton />
      </header>
      <h1 className="text-[40px] leading-[1.05] font-semibold tracking-[-0.015em]">Mi colección</h1>
      <Suspense fallback={<CollectionSkeleton />}>
        <CollectionContent />
      </Suspense>
    </PageContainer>
  );
}

async function CollectionContent() {
  await requireUser();
  const items = await listCollection();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-card bg-surface px-6 py-12 text-center shadow-card">
        <p className="text-2xl font-semibold">Aún no tienes discos</p>
        <p className="max-w-xs text-sm text-ink-soft">Escanea el código de barras de un disco para agregarlo con sus canciones.</p>
        <Link
          href="/scan"
          className="flex h-12 items-center gap-2 rounded-control bg-ink px-5 font-bold text-on-ink hover:opacity-90"
        >
          <ScanBarcode className="size-5" aria-hidden />
          Escanear mi primer disco
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Con pocos discos el destacado solo repetiría la cuadrícula. En escritorio va junto al resumen. */}
      {items.length >= 3 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <FeaturedRelease release={items[0].release} />
          <CollectionStats items={items} className="hidden lg:flex" />
        </div>
      )}
      <CollectionGrid items={items} />
    </>
  );
}

function CollectionSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-label="Cargando colección">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="h-44 rounded-card bg-track lg:h-60" />
        <div className="hidden rounded-card bg-track lg:block" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className={index === 4 ? "hidden aspect-square rounded-lg bg-track xl:block" : "aspect-square rounded-lg bg-track"} />
        ))}
      </div>
    </div>
  );
}
