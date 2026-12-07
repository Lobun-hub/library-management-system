# Lobun Library Management System

A full-stack library application for discovering books, managing patron
accounts, processing borrow requests, and reserving study spaces.

## Project links

- **GitHub repository:** [Lobun Library Management System](https://github.com/Lobun-hub/library-management-system)
- **Commit history:** [Repository commits](https://github.com/Lobun-hub/library-management-system/commits/main/)
- **Contributor record:** [Individual contribution log](CONTRIBUTIONS.md).
  Francis Lobun completed the project as an individual contributor; AI coding
  assistance is disclosed in the log.
- **Live frontend:** [Lobun Library on Vercel](https://library-management-system-sand-kappa-63.vercel.app/)
- **Live backend:** [NestJS API on Render](https://library-management-system-1-btd8.onrender.com/)
- **Backend health check:** [Production health endpoint](https://library-management-system-1-btd8.onrender.com/health)

Production frontend and API health were last verified on December 7, 2026.

## Live deployment

- **Client:** [Lobun Library on Vercel](https://library-management-system-sand-kappa-63.vercel.app/)
- **API:** [NestJS API on Render](https://library-management-system-1-btd8.onrender.com/)
- **API health:** [Production health check](https://library-management-system-1-btd8.onrender.com/health)

The health endpoint currently returns `{"status":"ok"}`.

## What it includes

- Searchable, filterable book and genre catalog.
- ISBN-matched book covers from Open Library, with designed covers as a fallback.
- Patron registration, login, profile, and reading list.
- Password recovery using expiring, single-use reset tokens (SMTP configuration
  is required to deliver email in production).
- Borrow requests with librarian status updates and server-calculated late
  fines.
- Study-space bookings with backend overlap checks and a visual, navigable
  weekly calendar for librarians.
- Librarian pages for request approval, lending, returns, booking
  cancellation, and catalog administration.
- Private PDF e-books and MP3 audiobooks served through short-lived Supabase
  Storage signed URLs.
- PostgreSQL persistence through Prisma, with a NestJS API and React client.

## Capstone advanced feature

The weekly booking calendar groups confirmed and cancelled reservations by
day, highlights the current day, and lets librarians move between weeks and
cancel confirmed bookings from the schedule. It uses the existing
`GET /admin/bookings` and `PATCH /admin/bookings/:id/cancel` API contracts.

## Screenshots

### Catalog

![Production catalog screenshot](docs/screenshots/catalog.png)

### Book details

![Production book detail screenshot](docs/screenshots/book-detail.png)

### Create account

![Production account registration screenshot](docs/screenshots/registration.png)

### Sign in

![Production sign-in screenshot](docs/screenshots/login.png)

### Robert Greene search results

![Catalog search results for Robert Greene](docs/screenshots/robert-greene-search.png)

## Book covers

The client requests medium-sized covers for catalog cards and large covers
for detail pages directly from the
[Open Library Covers API](https://openlibrary.org/dev/docs/api/covers), using
ISBN-10 or ISBN-13 values that pass checksum validation. Images are not stored
in the application. If a cover is missing or unavailable, the existing
designed cover is shown instead. The fictional sample titles use placeholder
ISBNs and therefore keep the designed covers. Review the provider's current
terms and applicable image rights before public or commercial use; the footer
links to Open Library as a courtesy.

## Technology

- Node.js 24 (verified with Node 24.12)
- React 19, Vite 8, React Router, Tailwind CSS 4, TanStack Query, and Axios
- NestJS 12, TypeScript, and Vitest
- PostgreSQL and Prisma ORM 7
- Supabase PostgreSQL and private Storage for optional digital editions

## Run locally

Use a development PostgreSQL database. The application does not create a
database for you.

1. Install each package set from the repository root:

   ```powershell
   npm ci
   npm ci --prefix api
   npm ci --prefix client
   ```

2. Create local environment files:

   ```powershell
   Copy-Item api\.env.example api\.env
   Copy-Item client\.env.example client\.env
   ```

3. Set `DATABASE_URL` in `api/.env` to your PostgreSQL development database,
   replace `JWT_SECRET` with a random value of at least 32 characters, and
   confirm `CORS_ORIGIN` includes the client origin. One way to generate a
   secret is:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

4. Generate the Prisma client, apply migrations to the development database,
   and add the sample catalog:

   ```powershell
   npm run db:generate
   npm run db:migrate:dev
   npm run db:seed
   ```

5. Start the API and client in separate terminals:

   ```powershell
   npm run dev:api
   npm run dev:client
   ```

   Open `http://localhost:5173`. The API listens on `http://localhost:3000`;
   `GET /health` checks both the API and its database connection.

`db:migrate:dev` is for local development. For a deployed environment, use the
reviewed release procedure in [Deployment](docs/DEPLOYMENT.md); never point a
development migration command at production.

## Quality checks

Run the same checks locally that CI runs:

```powershell
npm run check
```

Individual commands are available as `npm run lint`, `npm test`, and
`npm run build`. API unit tests and e2e tests run with Vitest; client
interaction tests use Vitest, jsdom, and Testing Library. Run the API e2e
suite independently with:

```powershell
npm run test:e2e --prefix api
```

The riskiest behavior has focused coverage: API unit tests exercise booking
time validation and overlap conflicts, borrow-request rules and server-side
fine calculation, and authorization boundaries. API e2e tests send HTTP
requests through the Nest application to verify authentication and patron /
librarian role enforcement, as well as rejection of an overlapping booking.
Client interaction tests cover important patron and librarian page states,
including reading lists, password recovery, borrow requests, and bookings.

## Main API routes

| Access | Routes |
| --- | --- |
| Public | `GET /health`, `GET /books`, `GET /books/:id`, `GET /genres` |
| Patron | `GET, POST /borrow-requests`; `GET, POST /bookings` |
| Librarian | `GET /admin/borrow-requests`, `PATCH /admin/borrow-requests/:id`, `GET /admin/bookings`, `PATCH /admin/bookings/:id/cancel` |
| Librarian | Create, update, and delete books through `/books` |

Authenticated routes require a bearer token. Registration creates a patron;
librarian access must be provisioned by a trusted administrator and is never
accepted from the registration request.

## Project documentation

- [Architecture and data model](docs/ARCHITECTURE.md)
- [Deployment plan and release checklist](docs/DEPLOYMENT.md)
- [Operations and maintenance](docs/OPERATIONS.md)
- [Contribution and verification guide](CONTRIBUTING.md)
- [Individual contribution log](CONTRIBUTIONS.md)
- [API/Postman collection](docs/postman_collection.json)
