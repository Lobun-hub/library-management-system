# Contributing

## Development workflow

1. Create a focused branch and keep changes scoped to one behavior.
2. Add or update tests for behavior changes.
3. Update the README or relevant `docs/` page when setup, routes, data rules, or
   operations change.
4. Run `npm run check` before opening a pull request.

## Code conventions

- Keep Nest controllers focused on HTTP concerns; put domain rules in
  injectable services.
- Validate request bodies with DTOs and use Prisma-generated enums and types.
- Derive user ownership and monetary values on the server.
- Keep React components accessible: labels for inputs, semantic buttons,
  visible keyboard focus, and clear loading/error states.
- Avoid logging tokens, passwords, database URLs, or patron personal data.

## Database changes

- Create migrations only against a development database with
  `npm run db:migrate:dev`.
- Review generated SQL for data-preserving behavior and appropriate foreign
  keys/indexes.
- Commit the schema and migration together.
- Never use a destructive reset command against shared or production data.

## Pull request checklist

- [ ] Tests cover the changed behavior and important failure cases.
- [ ] `npm run check` passes locally.
- [ ] Documentation and Postman examples are current.
- [ ] No secrets, generated build output, or unrelated formatting changes are
      included.
