# API schemas

Runtime Zod schemas for Campus API vocabulary that more than one feature
reads: session scopes, roles, cohort statuses, feedback types and statuses,
pagination meta, and the error envelope, plus the words each cohort role
reads as. Each schema is bound to
its generated OpenAPI type with `z.toZod`, so a value added or removed upstream
fails `pnpm typecheck` here instead of drifting silently.

## Interface

```ts
import {
  cohortRoleSchema,
  parseExceptionCode,
  type Simplify,
} from "@/core/api/schemas";
```

- `sessionScopeSchema`, `systemRoleSchema`, `cohortRoleSchema`,
  `userStatusSchema`, `cohortStatusSchema`, `exceptionCodeSchema`: enums equal
  to the generated types.
- `feedbackTypeSchema`, `feedbackStatusSchema`: the feedback vocabulary read
  by both the member popup and the admin page.
- `avatarUrlSchema`: a person's picture address, kept only when it is https
  and read as `null` otherwise, so the initial shows instead of the body
  failing.
- `paginationMetaSchema`: `{ page, totalPages }` of a paginated list; other
  meta fields are stripped.
- `paginationMetaWithTotalSchema`: the same plus `total`, for a screen that
  shows counts.
- `parseExceptionCode(body)`: the `error.code` of an API error body, or
  `undefined` for anything else.
- `Simplify<T>`: flattens a `Pick<…> & {…}` type so `z.toZod` can compare
  it with a schema's inferred output.
- `COHORT_ROLE_LABELS`: "Student" for each `CohortRole`. Typed
  `Record<CohortRole, string>`, so a new role fails `pnpm typecheck` until it
  has its word. The plurals ("Students") are read by administration only and
  live in `features/admin/role-labels.ts`.

## Rules

- Bind every schema to its generated type with `z.toZod`. Never copy enum
  literals into a feature.
- A feature schema that validates a response strips to the fields the feature
  reads (`z.object`) and returns `schema.safeParse(value).data` (the
  stripped output, `undefined` on failure), never the input, typed as
  `Simplify<Pick<Dto, …>>`.
- Lint (`config/zod-restrictions.json`) bans, in `app/`, `core/`,
  `features/` and `shared/`: `looseObject` and `strictObject` (called on `z`
  or imported by name), `.loose()`, `.passthrough()`, `.catchall()` and
  `.omit()` on any receiver, `.strict()` and `.merge()` on a chain that starts
  at `z`, and a `reportInput` key. Name outbound fields with `.pick()`. `.strict()` or `.merge()` on a schema variable is not
  caught: review it. Response schemas strip with `z.object`; Zod
  issues never carry raw input.
- Only vocabulary shared by two or more features lives here. A feature's own
  response shapes stay in its `schemas/` folder.

## Tests

```bash
pnpm vitest run --project unit core/api/schemas
```
