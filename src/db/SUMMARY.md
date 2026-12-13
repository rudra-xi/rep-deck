# `src/db/`

Drizzle ORM setup + Postgres client. Owns the data layer.

## Files

- `index.ts` — creates the singleton `db` client (postgres-js driver),
  also exports the raw `client`, and re-exports everything from
  `./schema`. Throws at import time if `DATABASE_URL` is missing.
- `schema/` — table definitions, see `schema/SUMMARY.md`.
- `seed.ts` — dev-only sample data seeder. Needs `SEED_USER_ID` in the
  env. Wipes and re-creates one user, 3 program versions (v1 and v2
  archived, v3 active), up to 120 workout sessions over ~168 days (5-day
  cycle) with sets and PR flags, 24 weekly body measurements, and 3
  goals.

## Connection Strategy

The client is configured with:

- `ssl: { rejectUnauthorized: false }`
- `max: 10` connections
- `idle_timeout: 20s`
- `connect_timeout: 10s`
- `prepare: false` (disables prepared statements for compatibility)

Runtime uses `DATABASE_URL` (Supavisor pooler, port 6543) to avoid
connection exhaustion in serverless. Migrations use `DIRECT_URL` (direct
Postgres, port 5432) because DDL doesn't survive pooling.

## Do Not

- Don't import `db` inside a Client Component.
- Don't run migrations against `DATABASE_URL`.
