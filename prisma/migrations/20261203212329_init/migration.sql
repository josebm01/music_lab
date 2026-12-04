-- CreateTable
CREATE TABLE "releases" (
    "id" UUID NOT NULL,
    "release_group_id" UUID,
    "title" TEXT NOT NULL,
    "artist" TEXT NOT NULL,
    "date" TEXT,
    "country" TEXT,
    "barcode" TEXT,
    "label" TEXT,
    "catalog_number" TEXT,
    "format" TEXT,
    "primary_type" TEXT,
    "has_cover" BOOLEAN NOT NULL DEFAULT false,
    "fetched_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "releases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracks" (
    "id" UUID NOT NULL,
    "release_id" UUID NOT NULL,
    "disc_number" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "artist" TEXT,
    "length_ms" INTEGER,
    "recording_id" UUID,

    CONSTRAINT "tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_items" (
    "id" UUID NOT NULL,
    "release_id" UUID NOT NULL,
    "location" TEXT,
    "notes" TEXT,
    "acquired_at" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "releases_barcode_idx" ON "releases"("barcode");

-- CreateIndex
CREATE UNIQUE INDEX "tracks_release_id_disc_number_position_key" ON "tracks"("release_id", "disc_number", "position");

-- CreateIndex
CREATE INDEX "collection_items_release_id_idx" ON "collection_items"("release_id");

-- CreateIndex
CREATE INDEX "collection_items_created_at_idx" ON "collection_items"("created_at");

-- AddForeignKey
ALTER TABLE "tracks" ADD CONSTRAINT "tracks_release_id_fkey" FOREIGN KEY ("release_id") REFERENCES "releases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_release_id_fkey" FOREIGN KEY ("release_id") REFERENCES "releases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
