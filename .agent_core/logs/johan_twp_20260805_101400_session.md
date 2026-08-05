---
created_at: '2026-08-05T10:14:00.137615'
username: johan_twp
---
Work Log - Dev server setup, email preview fix, and tyre-log mileage/distance tracking

## Overarching Goals

Get local dev servers running cleanly, then extend the driver-facing Log
Tyres form (built in a prior session) so drivers also record the vehicle's
mileage at the moment a tyre is logged, and surface how far the vehicle has
driven since on the fleet dashboard's tyre log summary popup.

## What Was Accomplished

### Dev server setup
- Started `npm run dev` (Next.js) and `npm run email:dev` (React Email
  preview). Port 3000 was held by a stray `node` process (PID 19980) left
  over from an earlier session; killed it and restarted cleanly on 3000.
- `email:dev` needed `@react-email/ui` installed. First install picked up
  `^6.9.1`, which mismatched the project's `react-email@6.9.0` and blocked
  on an interactive version-mismatch prompt in a non-interactive shell.
  Reinstalled pinned to `6.9.0` to match, which resolved it.

### Tyre log mileage + distance-since-logged
Added a "Mileage" field to the Log Tyres form (`tyre-log-dialog.tsx`), one
level above Size in each tyre-position panel, matching the existing
per-position field pattern:
- Required, validated as a non-negative integer, and automatically copied to
  all four positions via the existing "Use for all 4 tyres" button (no new
  logic needed - it already spreads the whole slot object).
- Two design decisions were confirmed with the user before implementing:
  mileage should feed into the same mileage-history system used by Vehicle
  Checklists/Service Invoices (so it can also update the vehicle's official
  Mileage column), and it should be a required field.

Schema (`src/db/schema.ts`, migration `0024_add_tyre_log_mileage.sql`):
- Added `'Tyre Log'` to the `mileage_source` enum.
- Added a nullable `mileage` integer column to `tyre_logs` - nullable because
  existing rows predate this column and have no recorded value; the app
  layer requires it for all new submissions instead of a DB constraint.
- Migration generated via `drizzle-kit generate` (no interactive rename
  prompt needed, purely additive) and applied directly against the database
  in `.env` via `scripts/migrate.mjs`.

Server action (`src/app/driverinterface/actions.ts`):
- `isValidTyreInput` now also validates `mileage` as a non-negative integer
  string.
- `submitTyreLog` wraps the tyre log insert and a new
  `recordMileageAndRefreshVehicle` call (source `"Tyre Log"`) in a single
  `db.transaction`, using the max of the submitted positions' mileage values
  as "the" reading for that submission event.

Dashboard summary popup (`tyre-log-summary-dialog.tsx`,
`src/app/(protected)/dashboard/page.tsx`, `vehicles-table.tsx`):
- `TyreLogEntry` gained a `mileage: number | null` field, threaded through
  from the dashboard's tyre-log query.
- `TyreLogSummaryDialog` now takes a `currentMileage` prop (the vehicle's
  fleet-overview Mileage) and renders a new "Mileage Covered" column:
  `currentMileage - entry.mileage` per position, or `"-"` when the entry
  predates this feature and has no recorded mileage.

### Verification
- `npx tsc --noEmit` passed clean after all changes.
- Used Playwright (read-only, no submissions) against the live dev server to
  confirm: the Mileage field renders correctly above Size; entering a value
  on Front Left and clicking "Use for all 4 tyres" propagates it to Back
  Right; and, after logging in as admin, the dashboard's tyre log summary
  dialog for a real vehicle (`JYX386EC`) renders the new "Mileage Covered"
  column showing "-" for its legacy entries (which have no mileage
  recorded) without erroring.
- Deliberately avoided ever clicking Submit during form testing and avoided
  selecting `JYX386EC` for any write - that vehicle already has known
  unresolved test-data contamination from a prior session (see that session's
  log), so no further test data was risked against it.
- All scratch Playwright scripts and screenshots were deleted after use;
  none were committed.

## Key Files Affected

- `src/db/schema.ts` - `mileage_source` enum gained `'Tyre Log'`; `tyre_logs`
  gained a nullable `mileage` column.
- `drizzle/migrations/0024_add_tyre_log_mileage.sql` (new) - applied to the
  database in `.env`.
- `src/components/tyre-log-dialog.tsx` - `TyreSlotState.mileage`, new
  `isValidMileage` helper, `isSlotFilled` now requires it, new Mileage
  `Input` field, submit payload includes it per position.
- `src/app/driverinterface/actions.ts` - `isValidTyreInput` validates
  mileage; `submitTyreLog` now runs in a `db.transaction`, inserts mileage
  per tyre row, and calls `recordMileageAndRefreshVehicle` with source
  `"Tyre Log"`.
- `src/components/tyre-log-summary-dialog.tsx` - `TyreLogEntry.mileage`,
  `currentMileage` prop, new "Mileage Covered" grid column.
- `src/app/(protected)/dashboard/page.tsx` - passes `log.mileage` through to
  each `TyreLogEntry`.
- `src/components/vehicles-table.tsx` - passes `vehicle.currentMileage` into
  `TyreLogSummaryDialog`.
- `package.json` / `package-lock.json` - added `@react-email/ui@6.9.0` (dev
  dependency, pinned to match `react-email@6.9.0`).

## Errors and Barriers

- Right after applying migration `0024`, the dev server briefly threw
  `column "mileage" does not exist` on the dashboard's tyre-log query, even
  though a direct query against the same `DATABASE_URL` confirmed the column
  existed. Resolved on its own within the session - most likely transient
  replication/propagation lag on the remote Postgres host rather than a real
  migration problem. Re-ran the same read-only verification a bit later and
  it succeeded cleanly. Worth keeping in mind if a schema change appears to
  fail immediately after a migration in a future session - retrying after a
  short wait may be all that's needed before assuming something is actually
  broken.

## What Comes Next

- `CHECKLIST_ALERT_EMAILS` and this session's other local-only changes
  aside, this feature has not yet been deployed - it only exists on `dev`
  locally and via the applied migration on the shared database. A future
  "deploy" request should promote it through `test` -> `main` as usual.
- The "Mileage Covered" figure will read "-" for every tyre currently
  in the system, since no tyre log submitted before this session has a
  recorded mileage. It will only start showing real distances once drivers
  submit new tyre logs through the updated form.
- `JYX386EC`'s known test-data contamination (`landSupportName` = "Test
  Driver", two `dummy-invoice.txt` service log rows, ids 148/149) is still
  unresolved from a prior session - not touched this session either.
