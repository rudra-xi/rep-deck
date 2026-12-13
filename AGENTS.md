# Rep Deck — Agent Guide

## Project Overview

Strength-training tracker. Next.js 16 (App Router), React Compiler,
TypeScript, Tailwind v4, Drizzle ORM + Postgres (Supabase), Biome.

## Critical Conventions

- **Units:** All weights stored in **kg**, all measurements in **inches**.
  Conversion happens ONLY in `src/lib/units.ts` (via `UnitProvider`) at
  the view layer. Never store lb/cm. DB writes convert via
  `parseWeightToKg` / `parseMeasurementToIn`; DB reads convert via
  `formatWeight` / `formatMeasurement`.
- **Imports:** import from the barrels — `@/lib`, `@/types`,
  `@/actions`, `@/hooks`, `@/constants`, and the component aliases
  (`@/common`, `@/dashboard`, `@/plans`, ...). Don't import deep paths
  such as `@/lib/units` or `@/types/progress`. The only deep imports
  left are `@/lib/env` in `src/proxy.ts` and `src/utils/supabase/*`.
- **1RM:** Epley formula (`weight * (1 + reps / 30)`), computed inline
  at read time in `src/actions/progress/strength.ts` and
  `breakdown.ts`, and in `src/actions/workout/check-pr.ts` and
  `src/actions/goals/crud.ts`. There is no shared helper yet. It is
  **not** stored on the set row — only `isPR` (a boolean) is persisted.
  The raw `weight` + `reps` are the source of truth.
- **PRs:** `isPR` is computed at save time by `checkIfPR()` in
  `src/actions/workout/check-pr.ts` — it compares the set's Epley 1RM
  against all prior sets for that exercise and flags `true` on a new
  max.
- **Programs are versioned, not yet immutable.** `duplicatePlan()` bumps
  `version` and creates a new `programTemplates` row, and
  `workoutSessions.programId` uses `onDelete: "set null"` so history
  survives program deletion. However, editing a plan currently mutates
  the existing row in place (`updatePlan`, `addPlanDay`,
  `addExerciseToDay`). Treat "editing forks a new version" as a planned
  target, not current behavior.
- **Themes:** `html[data-theme]` + CSS custom properties. All 8 themes
  force `--radius: 0`. Never hardcode a radius.
- **Server actions** live in `src/actions/`, grouped by domain
  (`auth`, `account`, `workout`, `plans`, `metrics`, `dashboard`,
  `progress`, `goals`). Each domain folder has an `index.ts` barrel, and
  `src/actions/index.ts` re-exports them all. Pages import actions;
  actions never import from `src/components/`. `src/db/` is imported
  only by actions and the seed script — client components may import
  **types** from it (type-only imports), never the runtime client.
- **Dead files:** the `_original.ts` files in `src/actions/*/` are old
  copies. Nothing imports them. Don't edit them and don't copy from
  them.
- **Capitalization:** Exercise names, program names, and day labels are
  normalized with `toCapitalized()` from `src/lib/to-capitalized.ts`
  before every DB write. Match this when adding new write paths.

## Folder Map

- `src/app/(user)/` — authenticated routes (dashboard, workout-log,
  metrics, plans, progress, account)
- `src/app/(extra)/` — public pages (privacy, terms)
- `src/app/api/` — route handlers (`auth/google`, `user`)
- `src/app/auth/callback/` — Supabase OAuth callback route
- `src/proxy.ts` — session refresh proxy (Next middleware)
- `src/actions/` — server actions (the app's API surface), one folder
  per domain, each with an `index.ts` barrel
- `src/db/` — Drizzle client (`index.ts`), schema (`schema/`), seed
- `src/lib/` — shared helpers (`units.ts`, `storage.ts`, `utils.ts`,
  `to-capitalized.ts`, `weekday-anchor.ts`, `roadmap.ts`, ...) plus the
  `index.ts` barrel. `env.ts` lives here too.
- `src/constants/` — static data (`roadmap.ts` holds `CURRENT_VERSION`
  and `ROADMAP`, plus `navigation.ts`, `exercises.ts`,
  `challenges.ts`, `heatmap.ts`, `landing.ts`) with an `index.ts` barrel
- `src/hooks/` — hooks grouped per feature (`account-hook`,
  `dashboard-hook`, `metrics-hook`, `plans-hook`, `progress-hook`,
  `workout-log-hook`), all re-exported from `src/hooks/index.ts`
- `src/components/ui/` — design system primitives (no barrel)
- `src/components/@<feature>/` — feature components, one `index.ts`
  barrel per folder
- `src/types/` — shared TypeScript types (`account`, `dashboard`,
  `goals`, `metrics`, `progress`, `workout-log`) with an `index.ts`
  barrel
- `src/utils/` — `supabase/` clients (`client`, `server`, `proxy`) and
  the `dicebear/` avatar helper

## Commands

- `bun dev` — dev server
- `bun run build` — production build
- `bun run lint` / `bun run format` / `bun run check:fix`
- `bunx drizzle-kit push` — push schema
- `bun src/db/seed.ts` — seed (generates ~100 sessions, 6 months
  of measurements, 3 programs)

## Gotchas

- `DATABASE_URL` uses the **pooler** (port 6543) for runtime.
- `DIRECT_URL` uses the **direct** connection (port 5432) for migrations.
  Drizzle config reads `DIRECT_URL`, not `DATABASE_URL`.
- React Compiler is on — don't manually `useMemo`/`useCallback`.
- Biome, not ESLint/Prettier. Don't add them.
- `src/db/index.ts` sets `prepare: false` on the postgres client.
  Don't re-enable it — it breaks against Supavisor.
- Server actions that return data used by `src/actions/dashboard/` or
  `src/actions/progress/` must be consistent about units: those readers
  return **raw DB units** (kg / inches) and let the view convert.
  `src/actions/metrics/` is the exception — it converts on the way out
  so the metrics page can render directly.
- `getUserPreferences()` is the single source of truth for the user's
  chosen units. Any new write path that accepts weights or measurements
  must call it first.
- Auth is checked **inside** every action via `getCurrentUser()`. Never
  assume the caller is authenticated.
- Every mutating action ends with `revalidatePath(...)`. The plans
  actions use `purgePlansCache()` (`src/actions/plans/cache.ts`) to
  invalidate both `/plans` and `/plans/[id]`.
- `@/lib` re-exports `src/lib/env.ts`, which reads the env vars when the
  module loads and throws if one is missing. So a client component that
  imports `@/lib` needs the env vars present at build time.

## What's Still TODO

`CURRENT_VERSION` in `src/constants/roadmap.ts` is `v0.3.0`. Milestones
v0.1.0 to v0.3.0 (Foundation, Measurement & Progress, Program
Flexibility) are `shipped`. The active milestone is **v0.4.0 —
Insights**.

- [ ] **Auto-progression** — hit the target reps, then suggest +2.5 kg
      next session. Deload hints after 4–6 weeks of load. `v0.4.0`,
      `in-progress`.
- [ ] **Plateau detection** — flag a lift that stalls for 3+ weeks.
      `v0.4.0`, `planned`.
- [ ] **Volume trends** — `v0.4.0`, `planned`. A weekly volume chart
      already exists (`src/actions/dashboard/volume.ts`).
- [ ] **True program immutability** — `duplicatePlan` already copies a
      plan into a new row, but `updatePlan`, `addPlanDay`, and
      `addExerciseToDay` still mutate the existing rows. Move them to
      fork-on-edit so `workoutSessions.programId` always points at the
      exact version performed.
- [ ] **Zod validation on every action.** Inputs are typed but not
      runtime-validated. See `src/actions/SUMMARY.md`.
- [ ] **Shared 1RM helper** — Epley is copied inline in
      `src/actions/progress/strength.ts` and `breakdown.ts`,
      `src/actions/workout/check-pr.ts`, and
      `src/actions/goals/crud.ts`. Move it to `src/utils/` and import it
      everywhere.
- [ ] **Tests** — no test runner is configured yet. Decide on Vitest or
      `bun test`.
- [ ] **Known type errors** — `npx tsc --noEmit` reports 4 errors:
      `src/actions/auth/sync-user.ts` (insert overload),
      `src/app/(user)/progress/page.tsx` (`scheduleData` prop mismatch),
      `src/components/@dashboard/training-volume-trend.tsx` (tick cast),
      `src/components/@progress/goal-tracker-card.tsx` (`fmtWeight` not
      in scope).
