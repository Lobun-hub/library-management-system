CREATE TYPE "DigitalMediaKind" AS ENUM ('EBOOK', 'AUDIOBOOK');

CREATE TABLE "DigitalMediaAsset" (
    "id" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "DigitalMediaKind" NOT NULL,
    "mimeType" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DigitalMediaAsset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DigitalMediaAsset_storagePath_key" ON "DigitalMediaAsset"("storagePath");
CREATE INDEX "DigitalMediaAsset_bookId_createdAt_idx" ON "DigitalMediaAsset"("bookId", "createdAt");

ALTER TABLE "DigitalMediaAsset"
ADD CONSTRAINT "DigitalMediaAsset_bookId_fkey"
FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
