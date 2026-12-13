# `src/lib/` — Shared Logic

The "glue" of Rep Deck: pure helpers, storage wrappers, and
cross-cutting constants that don't belong to a single feature folder. If
a piece of logic is used by more than one feature, it lives here.

Import from the barrel: `import { cn, startOfWeek } from "@/lib"`. Don't
import deep paths.

## Files

- `index.ts` — barrel. Re-exports every file below. **`env.ts` runs at
  import time**, so anything that imports `@/lib` needs the env vars set.
- `units.ts` — pure conversion helpers (kg ↔ lb, in ↔ cm) plus
  `formatWeight`, `parseWeightToKg`, `formatMeasurement`,
  `parseMeasurementToIn`, the `*String` variants, and the unit label
  maps (`WEIGHT_UNIT_LABEL`, `MEASUREMENT_UNIT_FULL`, ...). **All unit
  conversion happens here**, at the view layer. The database never sees
  lb or cm.
- `env.ts` — `env` object holding `SUPABASE_URL` and
  `SUPABASE_ANON_KEY`. Reads `process.env` when the module loads and
  throws if a key is missing.
- `storage.ts` — typed `localStorage` wrappers for workout drafts.
  Exports `STORAGE_KEYS`, `clearAllWorkoutData()`,
  `clearWorkoutSession()`, `hasWorkoutData()`, and
  `getAllWorkoutData()`.
- `utils.ts` — small generic helper. Currently `cn()` for class merging
  (clsx + tailwind-merge).
- `to-capitalized.ts` — `toCapitalized(str)` — capitalizes the first
  letter of each word. Used across actions to normalize exercise names,
  program names, and day labels.
- `big4-mapping.ts` — maps exercise names to the Big 4 lifts
  (`squat`, `bench`, `deadlift`, `ohp`) via `BIG4_EXERCISE_MAP` and
  `resolveBig4Key()`. Also `normalizeExerciseName()` and
  `getUnmappedBig4Presets()`.
- `weekday-anchor.ts` — weekday helpers for plan anchoring:
  `WEEKDAY_NAMES`, `WEEKDAY_SHORT`, the `Weekday` type,
  `isValidWeekday()`, `deriveWeekday()`, `deriveWeekdayName()`,
  `dayIndexForWeekday()`, `dayIndexForDate()`, `todayDayIndex()`,
  `deriveWeekdayShort()`.
- `start-of-week.ts` — `startOfWeek(d)` returns Monday 00:00 of the
  week that holds `d`.
- `goal-pace.ts` — `computePace()` (least-squares slope over recent
  points) and `etaWeeks()` for goal tracking.
- `format-target-reps.ts` — `formatTargetReps(range)` returns
  `{ value, label }` for a plan's target rep string, and hides the
  "reps" label for time-based targets.
- `roadmap.ts` — read helpers over `ROADMAP` from `@/constants`:
  `getItemsByVersion()` and `getNextUp()`. The roadmap data itself lives
  in `src/constants/roadmap.ts`.
- `contact.ts` — support email, GitHub repo/issue URLs, and the
  `build*MailtoUrl()` helpers used by the account page.

## Conventions

- **Pure functions only in named modules.** Anything with React state
  lives in a hook under `src/hooks/` or a component.
- **No DB imports.** If a helper needs data, it takes it as an argument.
  Data fetching belongs in `src/actions/`.
- **Types are exported alongside the function** they describe.
- **Add every new file to `index.ts`.** The barrel is the only public
  surface.

## Do Not

- Don't put feature-specific logic here. If only the workout-log flow
  uses it, it belongs in `src/components/@workout-log/`.
- Don't import from `src/components/` or `src/hooks/` here. This layer is
  a dependency of the UI, not a consumer of it.
- Don't add side effects at module load (like `env.ts` does) unless the
  value is needed everywhere. Lazy work keeps the barrel cheap to import.
