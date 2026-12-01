# Lobun Library Management System API

The NestJS API owns authentication, role checks, validation, catalog access,
borrow-request lifecycles, booking-conflict checks, and Prisma persistence.
The application overview and local setup are in the [root README](../README.md).

## Development

From the repository root:

```powershell
npm ci --prefix api
npm run db:generate
npm run dev:api
```

Configure `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN` in `api/.env` before
starting the server. `GET /health` returns `200` only when the database query
succeeds.

## Checks

```powershell
npm run lint:api
npm run test:api
npm run build:api
```

Tests use Vitest. Keep controllers focused on HTTP concerns, put domain logic
in services, validate request bodies with DTOs, and add or update tests when
behavior changes. Production migrations are applied with `npm run db:migrate`;
create new migrations only against a development database.

See [architecture](../docs/ARCHITECTURE.md),
[deployment](../docs/DEPLOYMENT.md), and
[operations](../docs/OPERATIONS.md) for additional guidance.
