---
created_at: '2026-08-05T10:14:00.137615'
username: johan_twp
---
Work Log - Dev server setup, tyre-log mileage tracking, trailer tyre logging, and dashboard header polish

## Overarching Goals

Get local dev servers running cleanly, then extend the driver-facing Log
Tyres form (built in a prior session) so drivers also record the vehicle's
mileage at the moment a tyre is logged, surface how far the vehicle has
driven since on the fleet dashboard's tyre log summary popup, extend the
same Log Tyres flow to trailers (which use a different Left/Right position
scheme and don't track mileage), and polish the Vehicles table's column
headers.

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

### Dialog width fix
The tyre log summary popup's "Mileage Covered" header and multi-word values
like "Mud Terrain" were wrapping onto two lines at the dialog's default
width. Widened `TyreLogSummaryDialog`'s `DialogContent` to `sm:max-w-2xl`
and added `whitespace-nowrap` to every header and value cell in its grid.
Verified live via screenshot, then committed separately (`9dedf8b`).

### Trailer tyre logging
Trailers use a different tyre layout (one left/right pair, no mileage
tracking at all) rather than the vehicle's four-corner/mileage scheme, so
the Log Tyres form and summary popup both needed to become asset-type-aware
rather than assuming a vehicle:
- `lib/tyres.ts` - new `TRAILER_TYRE_POSITION_LABELS` (`"Left Side"`,
  `"Right Side"`).
- `tyre-log-dialog.tsx` - `emptySlots`/`isSlotFilled` now take the active
  position set and a `requireMileage` flag, derived from the selected
  fleet item's `assetType`. Selecting a trailer swaps in the two-position
  set, hides the Mileage field entirely, and relabels the duplicate button
  "Use for both sides" (vehicles keep "Use for all 4 tyres"). Changing the
  selected vehicle/trailer resets `slots` to match the new position set.
- `driverinterface/actions.ts` - `submitTyreLog` now fetches the vehicle's
  `assetType` first (rather than just its `id`) to determine the valid
  position set and whether mileage is required, independently of whatever
  the client sent. Trailer submissions store `mileage: null` and skip the
  `recordMileageAndRefreshVehicle` call entirely (trailers don't have a
  mileage column reading to update).
- `trailers-table.tsx` - new `"tyreLog"` column ("Tyres"), reusing
  `TyreLogSummaryDialog` with `positions={TRAILER_TYRE_POSITION_LABELS}` and
  `showMileage={false}`.
- `tyre-log-summary-dialog.tsx` - `TyreLogSummaryDialog` gained optional
  `positions` (defaults to the vehicle's four-corner set) and `showMileage`
  props, so the same component serves both tables: the "Mileage Covered"
  column and its header are only rendered when `showMileage` is true, and
  `currentMileage` became optional to match.
- `dashboard/page.tsx` - passes the same `tyreLogsByVehicle` map (already
  built from all `tyre_logs` rows regardless of asset type) into
  `TrailersTable` as well as `VehiclesTable`.
- Verified live end-to-end (read-only): selecting a real trailer
  (`KDN662EC`) in the Log Tyres form showed the Left Side/Right Side grid
  with no Mileage field, and "Use for both sides" correctly propagated a
  filled slot to both positions - all confirmed without ever clicking
  Submit.

### Dashboard header polish
- Documents/Maintenance History/Checklist History column headers on the
  Vehicles table (already condensed to icon-only) now carry a native
  `title` attribute matching each column's existing label, so hovering
  shows the full name.
- Replaced the Mileage column's text label with the same tyre icon used on
  the driver interface's Log Tyres button (`/log-tyres-icon.png`, at the
  user's suggestion), with a matching "Mileage" tooltip.
- The icon initially rendered almost invisibly next to the bold Folder/
  Wrench/ClipboardList lucide icons at the same `size-4` (16px) box - traced
  to the icon's actual pixel content (a fully white, thin-lined silhouette)
  reading with much less visual weight than the lucide icons' bold strokes
  at small sizes. This is the same optical-footprint issue documented in an
  earlier session for this exact icon on the driver interface button
  (28px -> 36px, a ~1.29x compensation). Applied the same ratio here
  (16px -> 20px, `size-5`), confirmed by screenshot comparison against the
  other header icons before and after.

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
  `TyreLogSummaryDialog`; icon-only header `title` attributes; Mileage
  column header now the tyre icon instead of text.
- `package.json` / `package-lock.json` - added `@react-email/ui@6.9.0` (dev
  dependency, pinned to match `react-email@6.9.0`).
- `src/lib/tyres.ts` - new `TRAILER_TYRE_POSITION_LABELS`.
- `src/components/trailers-table.tsx` - new `"tyreLog"` column.
- `src/components/tyre-log-dialog.tsx` (further changes beyond the mileage
  field above) - asset-type-aware position set, mileage requirement, and
  duplicate-button label.
- `src/app/driverinterface/actions.ts` (further changes) - `submitTyreLog`
  now derives valid positions and mileage requirement from the vehicle's
  actual `assetType` fetched from the DB.
- `src/components/tyre-log-summary-dialog.tsx` (further changes) - optional
  `positions`/`showMileage` props; `currentMileage` made optional; dialog
  widened to `sm:max-w-2xl` with `whitespace-nowrap` throughout to fix
  header/value wrapping.
- `src/app/(protected)/dashboard/page.tsx` (further changes) - passes
  `tyreLogsByVehicle` into `TrailersTable`.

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

- None of this session's changes have been deployed yet - they only exist on
  `dev` locally (plus the applied migration on the shared database, which
  `test`/`main` already read from). A future "deploy" request should promote
  through `test` -> `main` as usual.
- The "Mileage Covered" figure will read "-" for every tyre currently
  in the system, since no tyre log submitted before this session has a
  recorded mileage. It will only start showing real distances once drivers
  submit new tyre logs through the updated form. The same applies to
  trailers' tyre summary (no mileage column there regardless, by design).
- `JYX386EC`'s known test-data contamination (`landSupportName` = "Test
  Driver", two `dummy-invoice.txt` service log rows, ids 148/149) is still
  unresolved from a prior session - not touched this session either.
- The Mileage column header icon is legible but still visually lighter than
  the bold lucide icons beside it, even after the 16px -> 20px size bump -
  the icon's thin white-line style is inherently less bold than a filled
  lucide glyph. If it still reads as too faint in daily use, the next step
  would be a bolder/thicker icon asset rather than further size increases.
