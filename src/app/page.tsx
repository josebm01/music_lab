import Link from "next/link";
import { Suspense } from "react";
import { ScanBarcode } from "lucide-react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { CollectionGrid } from "@/components/collection/CollectionGrid";
import { FeaturedRelease } from "@/components/collection/FeaturedRelease";
import { PageContainer } from "@/components/layout/PageContainer";
import { requireUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { listCollection } from "@/lib/collection";

export default function CollectionPage() {
  return (
    <PageContainer>
      <header className="-mb-2 flex items-center justify-between gap-4">
        <p className="text-xs font-semibold tracking-[0.18em] text-ink-soft uppercase">{APP_NAME}</p>
        <SignOutButton />
      </header>
      <h1 className="font-serif text-[40px] leading-[1.05] font-medium tracking-[-0.015em]">Mi colección</h1>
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
        <p className="font-serif text-2xl font-medium">Aún no tienes discos</p>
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
      {/* Con pocos discos el destacado solo repetiría la cuadrícula. */}
      {items.length >= 3 && <FeaturedRelease release={items[0].release} />}
      <CollectionGrid items={items} />
    </>
  );
}

function CollectionSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-label="Cargando colección">
      <div className="h-44 rounded-card bg-track" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="aspect-square rounded-lg bg-track" />
        ))}
      </div>
    </div>
  );
}
