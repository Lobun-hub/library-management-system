# Operations and maintenance

## Routine checks

- **Daily / on deploy:** check `/health`, API error rates, response latency,
  PostgreSQL connection usage, and hosting logs.
- **Monthly:** review dependency updates and security advisories, update
  packages in a dedicated change, and run `npm run check`.
- **Before each schema release:** inspect the migration, confirm it is
  additive/backward-compatible where possible, and verify a current backup.
- **Quarterly:** perform a restore drill in a non-production environment and
  review role assignments, CORS origins, and secret access.

## Database care

- Enable automated backups and point-in-time recovery according to the
  database provider's supported retention and recovery objectives.
- Keep migration files committed and immutable after they have reached a
  shared environment.
- Apply production migrations once per release using `npm run db:migrate`.
- Use `npm run db:migrate:dev` only against a development database.
- Do not run the sample seed on production after initial provisioning.
- Review table growth and indexes as catalog, borrowing, and booking volume
  grows.

## Secrets and access

- Store database URLs, JWT secrets, and observability keys in the host's secret
  manager, never in source control or build logs.
- Rotate credentials after suspected exposure and update dependent services
  together.
- Keep librarian role provisioning restricted to trusted administrators and
  review active librarian accounts periodically.
- Keep CORS limited to deployed client origins.

## Incident checklist

1. Check `/health` and the API's recent deploy and logs.
2. Confirm database availability, connection capacity, and migration state.
3. Check whether failures are isolated to authentication, catalog reads,
   borrowing, or bookings.
4. Roll back the application artifact if the incident began with a release;
   preserve database data unless a restore is explicitly approved.
5. Record the impact, mitigation, and a follow-up action after recovery.

Current limitations to track: access tokens are stored in browser
`localStorage`, librarian provisioning is operational/manual, and production
alert thresholds and backup targets must be set by the selected hosting
providers.
