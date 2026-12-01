CREATE TYPE "BorrowStatus" AS ENUM (
    'REQUESTED',
    'APPROVED',
    'BORROWED',
    'RETURNED',
    'OVERDUE',
    'CANCELLED'
);

CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED');

CREATE TABLE "BorrowRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "bookTitle" TEXT NOT NULL,
    "bookAuthor" TEXT NOT NULL,
    "status" "BorrowStatus" NOT NULL DEFAULT 'REQUESTED',
    "requestDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueDate" TIMESTAMP(3),
    "returnDate" TIMESTAMP(3),
    "fineAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "BorrowRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BorrowRequest_userId_requestDate_idx"
ON "BorrowRequest"("userId", "requestDate");

CREATE INDEX "BorrowRequest_bookId_status_idx"
ON "BorrowRequest"("bookId", "status");

CREATE INDEX "BorrowRequest_status_requestDate_idx"
ON "BorrowRequest"("status", "requestDate");

ALTER TABLE "BorrowRequest"
ADD CONSTRAINT "BorrowRequest_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "BorrowRequest"
ADD CONSTRAINT "BorrowRequest_bookId_fkey"
FOREIGN KEY ("bookId") REFERENCES "Book"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Space" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "detail" TEXT NOT NULL,

    CONSTRAINT "Space_pkey" PRIMARY KEY ("id")
);

INSERT INTO "Space" ("id", "name", "detail") VALUES
    ('quiet-room', 'Quiet Study Room', '1–2 people'),
    ('collaboration-table', 'Collaboration Table', 'Up to 4 people'),
    ('window-desk', 'Window Desk', '1 person');

ALTER TABLE "SpaceBooking" RENAME TO "Booking";
ALTER TABLE "Booking" RENAME CONSTRAINT "SpaceBooking_pkey" TO "Booking_pkey";
ALTER TABLE "Booking" RENAME CONSTRAINT "SpaceBooking_userId_fkey" TO "Booking_userId_fkey";
ALTER INDEX "SpaceBooking_spaceId_date_idx" RENAME TO "Booking_spaceId_date_idx";
ALTER INDEX "SpaceBooking_userId_date_idx" RENAME TO "Booking_userId_date_idx";

ALTER TABLE "Booking"
ADD COLUMN "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED';

ALTER TABLE "Booking"
ADD CONSTRAINT "Booking_spaceId_fkey"
FOREIGN KEY ("spaceId") REFERENCES "Space"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
