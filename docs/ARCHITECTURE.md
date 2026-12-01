# Architecture

## System boundaries

- **Client (`client/`)**: React pages, navigation, patron-facing actions, and
  API requests. `AuthProvider` owns the authenticated profile and
  `ReadingListProvider` owns the saved-book state.
- **API (`api/src/`)**: NestJS modules group controllers, services, and DTOs by
  domain. Controllers authenticate/authorize HTTP requests; services enforce
  business rules and use `PrismaService` for persistence.
- **Database (`api/prisma/`)**: PostgreSQL stores users, books, genres,
  reading-list entries, borrowings, borrow requests, physical spaces, and
  bookings. Prisma migrations are the source of truth for schema changes.

## Authorization

Registration always creates a `PATRON`. `JwtAuthGuard` validates bearer tokens;
`RolesGuard` limits patron and librarian endpoints. A client-supplied user ID
is never used to determine ownership. Librarian roles are provisioned through
trusted database administration rather than public registration.

The current browser client stores its JWT in `localStorage`. This is acceptable
for the current learning application, but production hardening should move to
secure, `HttpOnly`, `SameSite` cookies or another XSS-resilient session design.
See the production readiness notes in [Deployment](DEPLOYMENT.md).

## Data and lifecycle rules

- `Book` references a shared `Genre`; relational constraints prevent orphaned
  catalog records.
- `BorrowRequest` retains `bookTitle` and `bookAuthor` as a creation-time
  snapshot while keeping foreign keys to the patron and book.
- `BorrowStatus` and `BookingStatus` are database enums, not free-form strings.
- Fines are calculated by the API from a stored due date and the server return
  time. A client-provided fine is not used.
- `Booking` references a persisted `Space`. Confirmed bookings conflict when
  the existing start is before the new end and the existing end is after the
  new start. The check and insert run in a serializable transaction.

## Module map

| Module | Responsibility |
| --- | --- |
| `auth` | Registration, login, JWT strategy, role metadata and guards |
| `books`, `genres` | Catalog reads and librarian catalog writes |
| `users` | Profile, reading list, and existing direct borrowing flows |
| `borrow-requests` | Patron requests, librarian updates, and fine calculation |
| `bookings` | Patron space reservations, librarian listing, and cancellation |
| `prisma` | Shared generated Prisma client and database lifecycle |

## Verification

API services and access metadata have focused Vitest unit tests. The client
uses Testing Library to verify patron borrow requests and librarian request
and booking workflows. Run `npm run check` for schema validation, lint, tests,
and production builds.
