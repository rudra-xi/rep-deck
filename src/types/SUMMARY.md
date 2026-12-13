# `src/types/` — Shared TypeScript Types

Domain types and shared interfaces that don't belong to a single file or
feature. Types that are only used in one file should stay in that file.
Types that are used in two or more places graduate to here.

Import from the barrel: `import type { LoggedSet } from "@/types"`.

## Files

- `index.ts` — barrel. Re-exports every file below. Import from
  `@/types` rather than a deep path.
- `account.ts` — `UserProfile` and `UserPreferences` interfaces.
- `dashboard.ts` — `StrengthTrendDataPoint`, `KpiTrendShape`,
  `ConsistencyStatus`, `ConsistencyDay`, `ConsistencyWeek`,
  `WeeklyConsistencyResult`, `WeeklyVolumePoint`, `WeeklyVolumeResult`
  for the dashboard cards.
- `goals.ts` — `GoalTargetType`, `GoalDirection`, `Goal`, and
  `GoalWithProgress`. Imports `Big4Key` from `@/lib`.
- `metrics.ts` — `MeasurementFormData` for the measurement form.
- `progress.ts` — `BodyMetricPoint`, `LiftDetailPoint`,
  `SessionHistoryItem`, `TrainingFrequencyDay`, `StrengthOverviewPoint`,
  `MeasurementPoint`, `WeeklyRadarData`, `HeatmapDayStatus`,
  `ScheduleHeatmapDay`, `PlanDaySessionSummary`, `PlanDayBreakdown` for
  the progress page.
- `workout-log.ts` — `LoggedSet`, `Exercise`, `Day`,
  `ExercisePerformanceSummary`, and `ExercisePerformanceWithPR` for the
  workout-log flow.

## Conventions

- **Derive, don't duplicate.** If a type can be inferred from a Drizzle
  schema or a Zod schema, infer it. Hand-written types drift.
- **Schema-derived types stay in `src/db/schema/index.ts`.**
  `ExerciseWithMeta`, `DayWithExercises`, and `PlanWithStructure` live
  there, not here, because they extend the table types. Import them from
  `@/db/schema`.
- **No runtime code.** This folder is types-only. If it has a `.js`
  output, it doesn't belong here. `goals.ts` uses `import type`, so the
  `@/lib` dependency is erased at build time.
- **Prefer specific names over generic ones.** `WorkoutSet` beats `Set`
  (which collides with the JS built-in).
- **Add every new file to `index.ts`.**

## Do Not

- Don't put a type here "just in case." Types used once stay local.
- Don't re-export types from other packages (e.g. `z.infer<typeof X>`)
  unless the schema itself also lives in this folder.
- Don't import `src/lib` at runtime from here. Keep the dependency
  one-way: types may import from `lib`, `lib` must never import from
  `types`. A runtime import would create a cycle.
- Don't declare ambient globals here — those go in a `global.d.ts` at
  the project root.
