# library-management-system

## Schema Decisions

Books reference genres through `genreId` instead of embedding genre details in
each book. A genre is shared by many books, so storing it once avoids duplicated
names and descriptions and keeps updates consistent. The foreign-key relation
also lets the database enforce that every book belongs to an existing genre.
Books store descriptions for catalog details. Existing records receive an
empty default so the additive migration preserves them.

Users store their role as the `Role` enum, so only `PATRON` and `LIBRARIAN`
values are accepted by both the database and TypeScript client.

## Prisma vs. Document Databases

What felt different is that Prisma models relationships explicitly through
foreign keys and relations between separate tables. In a document database, I
might instead embed a genre snapshot inside each book document; with Prisma, a
book references one shared genre record, so joins and referential integrity are
handled by the relational database.

## Database Setup

Copy `api/.env.example` to `api/.env`, set `DATABASE_URL` to your PostgreSQL
connection string, and set `JWT_SECRET` to a long, unique random value. For
Supabase, copy the PostgreSQL URI from the Dashboard's **Connect** panel;
`SUPABASE_URL` and `SUPABASE_ANON_KEY` are not database connection strings. Use
the direct connection or session pooler URI, not the transaction pooler URI,
for migrations.

The API provides public genre and book reads, genre CRUD, librarian-only book
writes, `/auth/register` and `/auth/login`, and a bearer-token-protected
`/users/profile` endpoint. Registration creates patron accounts and returns an
access token; provision librarian roles through trusted database administration.
Login is limited to five attempts per minute per client IP.

Install dependencies from the repository root and API folder, then generate the
client, create the schema, and load the sample data:

```bash
npm install
npm install --prefix api
npm run db:generate
npm run db:migrate
npm run db:seed
```

`db:migrate` safely applies checked-in migrations without resetting the
database. Use `npm run db:migrate:dev` only with a development database to
create new migrations.

The sample seed data includes a Self-Help genre with books on habits, focus,
psychology, and personal growth, including seven titles by Robert Greene.

## Web Client

The React app in `client/` uses Tailwind CSS, React Router, and Axios. Set
`VITE_API_URL` in `client/.env` to the NestJS API URL (the default local value
is `http://localhost:3000`), then start both applications from the repository
root:

```bash
npm run start:dev --prefix api
npm run dev --prefix client
```

Open the Vite URL printed in the terminal. The catalog searches by title or
author, filters by genre, and opens each book at `/books/:id`.

The client also provides account registration and login, a member-only reading
list and borrowed-books page, a profile page, a librarian catalog-management
page, and a protected study-space request form. Reading lists and loans are
stored per account in PostgreSQL. Members may borrow one copy of a title for
seven days; return it before borrowing that title again. Profile deletion is
blocked while loans are active and removes the account's related data. The
study-space form is UI-only until a booking API is added. The JWT is stored in
localStorage for this learning milestone and sent as a bearer token for
authenticated API requests.

The API enforces librarian-only book creation, updates, and deletion. Member
reading-list, borrowing, and return endpoints derive the owner from the
authenticated JWT rather than accepting a client-supplied user ID.
