# `src/actions/` — Server Actions

Every data mutation in Rep Deck goes through a Server Action here. This
folder is the app's API surface. Pages and components **import** from
this folder; they never talk to `src/db/` directly.

Import from the domain barrel (`@/actions/dashboard`) or from the root
barrel (`@/actions`). Each domain folder has an `index.ts`.

## Layout, by Domain

- `auth/` — `getCurrentUser()` (the canonical auth check used by every
  other action), `signInWithGoogle()`, `signOut()`, and
  `syncUserWithDatabase()` / `generateDefaultAvatarSeed()` (called from
  the OAuth callback). `get-current-user.ts`, `sign-in.ts`,
  `sign-out.ts`, `sync-user.ts`.
- `account/` — `preferences.ts` (`getUserPreferences()`,
  `updatePreferences()`) and `profile.ts` (`getUserProfile()`,
  `updateProfile()`).
- `workout/` — `queries.ts` (`getActiveWorkoutPlan()`,
  `getWorkoutSessionDetails()`), `finish-session.ts`
  (`finishWorkoutSession()`, one `db.transaction`), `check-pr.ts`
  (`checkIfPR()`), `records.ts` (`getPersonalRecords()`),
  `performance.ts` (batched exercise history), `notes.ts`
  (`getLastSessionNote()`).
- `plans/` — `plan-crud.ts` (`getUserPlans()`, `createPlan()`,
  `updatePlan()`, `setActivePlan()`, `deletePlan()`,
  `duplicatePlan()`), `day-crud.ts` (add / update / duplicate / delete a
  day), `exercise-crud.ts` (add / update / delete / reorder exercises),
  `cache.ts` (`requireAuth()` and `purgePlansCache()`).
- `metrics/` — `crud.ts` (create / update / delete a measurement,
  `getMeasurementById()`) and `queries.ts` (`getMetricsData()`).
  Converts incoming values to DB-standard units (kg / inches) before
  writing.
- `dashboard/` — read-only aggregations: `getDashboardData()`,
  `getWeeklyConsistency()`, `getWeeklyVolume()`.
- `progress/` — read-only aggregations: `getStrengthOverview()`,
  `getLiftDetails()`, `getRecentSessions()`, `getTrainingFrequency()`,
  `getBodyMetrics()`, `getPlanDayBreakdown()`, `getScheduleHeatmap()`.
- `goals/` — `crud.ts` with `getGoals()`, `createGoal()`,
  `updateGoal()`, `deleteGoal()`.

The `_original.ts` files in each domain are old copies. Nothing imports
them. Don't edit or copy from them.

## Conventions

- **Every action checks auth itself** with `getCurrentUser()` (or
  `requireAuth()` from `plans/cache.ts`). Never assume the caller is
  authenticated.
- **Every mutating action calls `revalidatePath(...)`** after a
  successful write so the affected route re-renders with fresh data.
  The plans actions use `purgePlansCache()` to revalidate both `/plans`
  and `/plans/[id]`.
- **Input is typed but not validated at runtime yet.** Zod is not
  installed. Add schema validation before the next milestone (see the
  TODO list in `AGENTS.md`).
- **Errors return structured results**, not throws, so the UI can render
  them. Throw only for programmer errors (invariant violations).
- **Unit conversion happens in `metrics/` and `workout/`** before writing
  to the DB. Reads in `dashboard/` and `progress/` return raw DB units
  and let the view layer convert.
- **`getUserPreferences()`** from `account/preferences.ts` is the single
  source of truth for the user's preferred units. Actions that write
  measurements or weights call it first.
- **Capitalize names before writing** with `toCapitalized()` from
  `@/lib`.

## Do Not

- Don't call a mutating Server Action from inside another Server Action.
  Extract shared logic into a helper in `src/lib/` or `src/db/`.
  Read-only helpers (`getCurrentUser()`, `getUserPreferences()`) are
  fine to call.
- Don't import these from a Client Component without the `"use server"`
  boundary — the directive belongs at the top of the file, and these
  files already have it.
- Don't do multi-step mutations without a transaction.
  `workout/finish-session.ts` and the plans day/exercise actions wrap
  their writes in `db.transaction(...)`; follow that pattern.
- Don't import types from this folder. Shared types live in `src/types/`
  and schema-derived types in `src/db/schema/`.
