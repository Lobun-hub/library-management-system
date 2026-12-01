ALTER TABLE "Book"
ADD COLUMN "availableCopies" INTEGER NOT NULL DEFAULT 1;

UPDATE "Book"
SET "availableCopies" = "totalCopies";

CREATE TABLE "ReadingListItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReadingListItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Borrowing" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "borrowedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "returnedAt" TIMESTAMP(3),

    CONSTRAINT "Borrowing_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReadingListItem_userId_bookId_key"
ON "ReadingListItem"("userId", "bookId");

CREATE INDEX "ReadingListItem_bookId_idx"
ON "ReadingListItem"("bookId");

CREATE UNIQUE INDEX "Borrowing_userId_bookId_active_key"
ON "Borrowing"("userId", "bookId")
WHERE "returnedAt" IS NULL;

CREATE INDEX "Borrowing_userId_returnedAt_idx"
ON "Borrowing"("userId", "returnedAt");

CREATE INDEX "Borrowing_bookId_returnedAt_idx"
ON "Borrowing"("bookId", "returnedAt");

ALTER TABLE "ReadingListItem"
ADD CONSTRAINT "ReadingListItem_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReadingListItem"
ADD CONSTRAINT "ReadingListItem_bookId_fkey"
FOREIGN KEY ("bookId") REFERENCES "Book"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Borrowing"
ADD CONSTRAINT "Borrowing_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Borrowing"
ADD CONSTRAINT "Borrowing_bookId_fkey"
FOREIGN KEY ("bookId") REFERENCES "Book"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
