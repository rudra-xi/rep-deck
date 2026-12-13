# `src/app/` — Routes & Layouts

Next.js 16 App Router. Every folder here is a route segment. Pages are
thin: they fetch data via `src/actions/` and delegate rendering to a
`client-page.tsx` co-located in the same folder. Layouts own metadata and
page chrome; they do not fetch domain data unless the segment is
authenticated.

## Route Groups

- `/` — public landing page (`page.tsx`). Checks the session and
  redirects signed-in users to `/dashboard`.
- `(user)/` — authenticated app shell. One layout fetches
  `getUserPreferences()` + `getUserProfile()`, mounts `UnitProvider`,
  `Navigation`, `<main className="main-padding">`, and `Footer`.
  Contains `dashboard`, `workout-log`, `metrics`, `plans`, `progress`,
  `account`.
- `(extra)/` — public legal pages (`privacy`, `terms`). Share a minimal
  layout; no auth check, no nav.

## Per-Route Convention

Every user-facing route folder follows the same shape:

```
<route>/
  layout.tsx        ← metadata only (`export const metadata`)
  page.tsx          ← server component; fetches, then renders client-page
  client-page.tsx   ← "use client"; the actual UI
```

- `page.tsx` **never** renders JSX directly for `(user)` routes — it
  calls an action and passes the result as `initial*` props.
- `client-page.tsx` owns local UI state (selections, optimistic updates,
  modal open/close). It receives server data as props and never fetches
  on mount unless it needs a time-range refetch (e.g. `metrics`).
- `layout.tsx` is metadata-only for nested routes. The real chrome comes
  from the parent `(user)/layout.tsx`.

## Route Inventory

### `layout.tsx` (root)

Server component. Loads Zalando Sans via `next/font/google`, sets the
`<html>` shell, wraps children in `<LayoutProvider>`, and owns the full metadata
object (OG, Twitter, keywords, icons).

### `provider.tsx`

`"use client"`. Mounts `ThemeProvider` (next-themes, `attribute="class"`,
default `mocha`, 8 themes: green, wheat, rosepine, catppuccin, mocha,
orchid, frost, lime), the `@bprogress/next` route progress bar, and the
`Toaster`. It does **not** render `Navigation` or `Footer` — the
`(user)/layout.tsx` does that.

### `(user)/layout.tsx`

Server component, `export const dynamic = "force-dynamic"`. Fetches
`getUserPreferences()` and `getUserProfile()` in parallel, wraps children
in `<UnitProvider preferences={preferences}>`, renders `Navigation`,
`<main className="main-padding">`, and `Footer`. All unit conversion in
the tree below depends on this provider. It does not enforce auth.

### `(user)/dashboard/`

- `page.tsx` → `Promise.all` of `getDashboardData()`,
  `getPlanDayBreakdown(2)`, `getActiveWorkoutPlan()`,
  `getWeeklyConsistency(4)`, `getWeeklyVolume(8)`; passes the results as
  props.
- `client-page.tsx` → renders KPI cards, challenge card, strength chart,
  consistency strip, volume trend, last-workout snapshot.

### `(user)/workout-log/`

- `page.tsx` → `getActiveWorkoutPlan()`, passes as `initialPlan`.
- `client-page.tsx` → owns draft state via the `workout-log-hook` hooks
  (`useWorkoutDraft`, `useExerciseInputs`, `useExercisePerformance`).
  Lifts the performance map so both `PlannedExercises` and
  `ActiveSessionSummary` share it. Empty state when `initialPlan` is
  `null`.
- `[id]/page.tsx` → dynamic route. `getWorkoutSessionDetails(id)`,
  `notFound()` on miss, renders `<WorkoutDetail>`.

### `(user)/metrics/`

- `page.tsx` → renders `<MetricsClientPage />` with no props.
- `client-page.tsx` → fetches `getMetricsData("3M")` on mount (not via
  props) because the time-range toggle refetches. Owns `initialData` +
  `loading`.

### `(user)/plans/`

- `page.tsx` → `getUserPlans()`, passes as `initialPlans`.
- `client-page.tsx` → owns `selectedPlanId`, `selectedDayId`, and the
  optimistic `setActivePlan`. Syncs local state back to server props on
  revalidation. Empty state when no plans exist.

### `(user)/progress/`

- `page.tsx` → server-side auth guard: `getCurrentUser()`, redirect to
  `/` if unauthenticated. Then `getScheduleHeatmap(52)`,
  `getPlanDayBreakdown(3)`, `getActiveWorkoutPlan()`; passes
  `scheduleData`, `initialBreakdown`, `anchorWeekday`, `programName`.
- `client-page.tsx` → owns `timeRange` state
  (`"2M" | "3M" | "6M" | "1Y"`). Child cards fetch their own data.

### `(user)/account/`

- `page.tsx` → `Promise.all([getUserProfile(), getUserPreferences()])`,
  passes both as `initialProfile` / `initialPreferences`.
- `client-page.tsx` → renders `ProfileSection`, `PreferencesSection`,
  `ThemeSection`, `FeedbackSection`, `AboutSection`. No shared local
  state — each section owns its own.

### `(extra)/privacy/` and `(extra)/terms/`

- Static legal content. `page.tsx` is `"use client"` (for the TOC anchor
  links and `BackButton`), but has no data fetching. `layout.tsx` sets
  the page title.

### Root files

- `not-found.tsx` — 404 UI. Brand + "Back to dashboard" / "Home".
- `error.tsx` — route-level error boundary. Reset + Home buttons.
- `global-error.tsx` — root error boundary. Must render its own `<html>`
  and `<body>`; imports `globals.css` directly.
- `globals.css` — Tailwind v4 entry and theme tokens.
- `utilities.css` — custom `@utility` classes, e.g. `main-padding`,
  `main-space`, `fcard-flat`, `card-ease`.

### API routes

- `api/auth/google/route.ts` — GET; starts Google OAuth via Supabase and
  redirects to the provider URL. Callback goes to
  `${NEXT_PUBLIC_APP_URL}/auth/callback`.
- `auth/callback/route.ts` — GET; exchanges `code` for a session, calls
  `syncUserWithDatabase()`, redirects to `next` (default `/dashboard`).
  On a missing code it redirects to `/?error=missing_code`.
- `api/user/route.ts` — GET; returns the authenticated Supabase user as
  JSON, or 401. Used for smoke-testing auth wiring.

## Conventions

- **Metadata lives in `layout.tsx`, not `page.tsx`.** Even for
  single-page routes, use a `layout.tsx` to export `metadata`.
- **`page.tsx` is a server component.** It may be `async` and may
  `redirect()` / `notFound()`. It should not import `useState` or any
  client hook.
- **`client-page.tsx` is a client component.** It receives `initial*`
  props from the server page and owns interaction state.
- **Auth guards:** `(user)/layout.tsx` does not enforce auth — it
  assumes it. Individual pages that need a hard guard (e.g. `progress`)
  call `getCurrentUser()` and `redirect("/")` themselves. If you add a
  new `(user)` route, decide explicitly whether it needs a guard.
- **Empty states** live in `client-page.tsx`, not `page.tsx`, because
  they need client-side interactions (`CreatePlanDialog`, `Link`).

## Do Not

- Don't fetch from `client-page.tsx` on mount unless the data depends on
  client state (time range, filters). Pass it down from `page.tsx`.
- Don't put `"use server"` in any file under `src/app/`. Server actions
  belong in `src/actions/`.
- Don't add `<Navigation>` or `<Footer>` to a route layout. They are
  mounted once, in `(user)/layout.tsx`.
- Don't hardcode `--radius`. All 8 themes force `0`; use `rounded-none`
  or the `fcard-flat` utility.
