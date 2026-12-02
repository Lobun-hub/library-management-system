# Deployment plan

This repository is prepared for deployment, but does not yet include a
provider-specific hosting configuration. A practical baseline is a static
client host, a long-running Node.js API service, and managed PostgreSQL (the
current project configuration uses Supabase PostgreSQL).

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
| `PORT` | Optional; supplied by many application hosts |
| `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` | Optional observability credentials |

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
- **Environment variable:** `VITE_API_URL=https://your-api.example.com`

Set the API's `CORS_ORIGIN` to the exact deployed client origin, for example
`https://your-project.vercel.app`. Add each preview or custom domain that
should be allowed; do not use `*` in production.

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
   conflict handling, and librarian-only routes. Confirm errors and latency in
   the hosting logs.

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
