# Deployment guide

The production client is deployed on Vercel, the NestJS API runs on Render,
and PostgreSQL is hosted by Supabase. This document records the current
configuration, release procedure, and deployment issues resolved.

## Current production services

| Service | URL | Status |
| --- | --- | --- |
| React client | <https://library-management-system-sand-kappa-63.vercel.app/> | Live |
| NestJS API | <https://library-management-system-1-btd8.onrender.com/> | Live |
| API health | <https://library-management-system-1-btd8.onrender.com/health> | Returns `{"status":"ok"}` |

The production client is connected to the repository through Vercel. The API
health endpoint and client route were checked on 2026-12-02. Production
migrations have been applied to Supabase PostgreSQL.

## Environments

Keep development, staging, and production databases and credentials separate.
Use staging to exercise migrations and authenticated workflows before
production. Do not copy production data into development without an approved
sanitization process.

## Build and runtime configuration

Use Node.js 24 and the checked-in lockfiles. Build from the repository root:

```powershell
npm ci
npm ci --prefix api
npm ci --prefix client
npm run db:generate
npm run build
```

`npm run build:api` invokes Prisma Client generation before `nest build`.
Nest compiles the API to `api/dist/main.js`; the production start script runs
that JavaScript with Node rather than starting TypeScript directly.

Deploy `client/dist` to a static host. Set the build-time variable
`VITE_API_URL` to the public API origin and rebuild whenever it changes.

Run the API as a Node.js service using:

```powershell
npm run start:prod --prefix api
```

Set these API environment variables in the hosting platform's secret manager:

| Variable | Requirement |
| --- | --- |
| `DATABASE_URL` | TLS-enabled PostgreSQL URL; use the provider-recommended connection pool for the API runtime |
| `JWT_SECRET` | Unique random secret, at least 32 characters; never reuse development values |
| `CORS_ORIGIN` | Comma-separated exact client origins; wildcard origins are rejected in production |
| `CLIENT_URL` | Exact client origin used to construct password-reset links; HTTPS is required in production |
| `SMTP_HOST` | SMTP server hostname used to send password-reset emails |
| `SMTP_PORT` | Optional; defaults to `587` (`465` typically uses implicit TLS) |
| `SMTP_SECURE` | Optional; set `true` for implicit TLS, otherwise `false` |
| `SMTP_USER`, `SMTP_PASSWORD` | Optional SMTP authentication; configure both or neither |
| `SMTP_FROM` | Sender address displayed on password-reset emails |
| `SUPABASE_URL` | Supabase project URL used by the API to access private media storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret server-side key; never expose it to the client or commit it |
| `SUPABASE_MEDIA_BUCKET` | Optional private Storage bucket name; defaults to `library-digital-media` |
| `PORT` | Optional; supplied by many application hosts |
| `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` | Optional observability credentials |

For local development, the API allows the Vite origins on ports `5173` and
`5174` at `localhost` and `127.0.0.1` by default. If Vite uses another port,
add that exact client origin to `CORS_ORIGIN` and restart the API.

### E-books and audiobooks

The API stores PDF e-books and MP3 audiobooks in a **private** Supabase Storage
bucket and keeps their catalog metadata in PostgreSQL. Create a private bucket
named `library-digital-media` (or set `SUPABASE_MEDIA_BUCKET` to your chosen
name) and set its maximum file size to 100 MB. Allow only `application/pdf`
and `audio/mpeg` MIME types. Do not make the bucket public.

Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the API's secret manager.
The service-role key must remain server-side. Librarians can upload or remove
digital editions from **Manage the catalog**; signed-in patrons and librarians
can open them through one-hour signed URLs. The client never receives storage
credentials. Apply the `add_digital_media` Prisma migration as part of the
normal release migration procedure.

### Password reset email

The API provides `POST /auth/forgot-password` and `POST /auth/reset-password`.
Configure the SMTP and `CLIENT_URL` values above to deliver reset links. The
forgot-password endpoint intentionally returns the same response whether an
account exists or not; email delivery failures are logged server-side without
exposing account existence. Reset links use a one-time token that expires after
15 minutes, and only its SHA-256 hash is stored in PostgreSQL. Use SMTP
credentials from your email provider's secret manager configuration rather
than committing them to `.env.example` or source control.

### Find the Supabase PostgreSQL URL

1. Open the project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Select **Connect** at the top of the project page.
3. Choose the connection method, then copy the PostgreSQL connection string
   in URI format.
4. Replace `[YOUR-DATABASE-PASSWORD]` with the database password and
   percent-encode reserved characters in the password.
5. Add the complete URI as `DATABASE_URL` in the API host's secret or
   environment-variable settings. Do not commit it to the repository.

For a persistent API service, use the direct connection when the host supports
IPv6 (or the project's IPv4 add-on). If the host is IPv4-only, use Supabase's
shared **session pooler** connection string instead. Avoid the transaction
pooler for this long-running Prisma API. See Supabase's
[connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres)
for current connection options and details.

The API's `GET /health` endpoint includes a database query and can be used as a
readiness check. Configure the platform to stop routing traffic when it fails.
The service handles termination signals and closes Prisma connections.

## Example host configuration

These settings assume the API service runs from the repository root and the
React app is a separate static deployment.

### Render API

- **Root directory:** repository root
- **Build command:**

  ```sh
  npm ci && npm ci --prefix api && npm run build:api
  ```

- **Pre-deploy command:** `npm run db:migrate`
- **Start command:** `npm run start:prod --prefix api`

The API build script generates Prisma Client before compiling. The pre-deploy
command runs the checked-in migrations once for the release; do not put it in
the start command when the platform may start multiple replicas.

### Vercel client

- **Root directory:** `client`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `VITE_API_URL=https://library-management-system-1-btd8.onrender.com`
- **SPA routing:** [`client/vercel.json`](../client/vercel.json) rewrites client routes to `index.html`.

Set the API's `CORS_ORIGIN` to the exact deployed client origin, for example
`https://your-project.vercel.app`. Add each preview or custom domain that
should be allowed; do not use `*` in production.

For the current production deployment, set `CORS_ORIGIN` to
`https://library-management-system-sand-kappa-63.vercel.app`.

## Deployment issues resolved

- **API unreachable from a Vite development origin:** the API's development
  CORS defaults now include `localhost` and `127.0.0.1` on ports `5173` and
  `5174`. Production must still use the exact Vercel origin in `CORS_ORIGIN`.
- **Client using a local API URL in production:** Vercel must define
  `VITE_API_URL` as the Render API origin at build time; changing it requires a
  new client build and deployment.
- **Direct navigation to book detail routes:** Vercel's SPA rewrite serves
  the React entry point for paths such as `/books/:id`.
- **Blank book detail for authenticated patrons:** a null active-media value
  could be dereferenced during the initial book-loading render. The guard and
  regression test were added in commit `ed3d9c1` and deployed.
- **Clean CI install failure:** the client lockfile was synchronized with the
  runtime dependency required by CI so clean `npm ci` installs succeed.

Password reset endpoints are implemented, but production reset-email delivery
depends on the SMTP settings described above. Digital media delivery depends
on the private Supabase Storage bucket and server-side service-role key.

## Release procedure

1. Require CI (`npm run check`) to pass for the release commit.
2. Back up the target database and verify the backup is restorable.
3. Review the migration SQL. Apply it once as a release step with
   `npm run db:migrate` (Prisma `migrate deploy`); do not run migrations
   independently on every API replica. `npm run db:migrate:dev` wraps
   `migrate dev` and is for local schema development only.
4. Deploy the API, verify `/health`, and smoke-test public catalog reads and
   authenticated routes in staging.
5. Deploy the static client with the correct `VITE_API_URL` and exact CORS
   origin configured on the API.
6. Verify catalog search, registration/login, borrow-request access, booking
   conflict handling, the librarian weekly booking calendar and cancellation,
   and other librarian-only routes. Confirm errors and latency in the hosting
   logs.

`npm run db:seed` is intended for initial or controlled development/staging
setup, not routine production deploys. It updates seeded genre descriptions
and fills missing book descriptions.

## Rollback and production readiness

Prefer forward-compatible, additive migrations. If a release fails, roll back
the application artifact while keeping the additive schema in place, then
ship a forward fix. Restore a database backup only through an incident
procedure after assessing data written since the backup.

Before public production launch:

- Replace localStorage JWT storage with an XSS-resilient session design.
- Decide and document the librarian provisioning workflow and audit trail.
- Confirm HTTPS, strict CORS origins, database backups, rate limits, and alert
  ownership.
- Configure real observability credentials; placeholder Observe keys do not
  send telemetry.
- Test database restore and a complete staging release.
