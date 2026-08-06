---
created_at: '2026-08-06T13:38:18.564104'
username: johan_twp
---
Work Log - Team Overview feature build-out, nickname support, and a Tyre Log mileage bug fix

## Overarching Goals

Continue building out the Team Overview section with real per-person tracked
data (work contracts, Rescue.co insurance, Divvy Cards, Wildmedix first aid),
refine the table's usability (layout, frozen columns, sorting, name
display), and - most recently - track down and fix a real data-integrity bug
where logging a spare tyre was silently overwriting a vehicle's displayed
mileage in Fleet Overview.

## What Was Accomplished

### Work Contract, Rescue.co, Divvy Cards, Wildmedix, TIC/SWIFT columns
- **Work Contract**: click the renewal date to open a dialog asking only for
  a signing date and a file upload; the displayed date is always
  signing-date + 12 months, recomputed automatically on re-signing
  (`work-contract-dialog.tsx`, `updateTeamMemberWorkContract`, S3-backed file
  storage under `team/{memberId}/work-contract.*`, served via
  `/api/team-contracts/[id]`).
- **Rescue.co**: split out of a combined "TIC/Rescue.co" column into its own
  column. Shows a colored badge (green/orange/red, 14-day warning threshold)
  with the expiry month-year, switching to "Expired on [date]" once past due.
  Clicking it opens a view/edit dialog (expiry date, plan - All Africa/
  Southern Africa/East Africa/Kenya, duration - Annual/Short Term).
  Its column-header filter icon no longer free-text filters - it lists the
  distinct expiry dates present and, on selection, re-sorts the whole table
  by expiry (soonest first), temporarily replacing the department grouping;
  "All" restores department order.
- **Divvy Cards**: similar colored-badge pattern but simpler - clicking the
  date opens a single-field dialog to set/update just the expiry date, no
  separate plan/duration. 60-day warning threshold (vs. Rescue.co's 14).
- **Wildmedix** (renamed from the placeholder "Training" column): shows the
  first-aid refresher-course due month/year, imported from the "Wildmedix
  First Aid" tab of the TWP Team List spreadsheet via a new one-off script
  (`npm run db:seed:wildmedix` / `src/db/seed-wildmedix.ts`) - matched 16
  people by hand-verified name mapping (the sheet uses inconsistent
  nicknames/initials). Not yet a clickable dialog - a form for updating it
  is planned for a future session.
- **TIC** and **SWIFT**: new blank placeholder columns (TIC split out from
  the old combined column; SWIFT added fresh), header-only like TDC
  Medicals until their data sources are designed.
- Shared a single `expiryBadgeClassName`/`expiryBadgeLabel` helper
  (`src/lib/expiry-status.ts`) between Rescue.co and Divvy Cards instead of
  duplicating the green/orange/red logic per column.

### Table layout and usability
- Removed the bordered Card wrapper around the table so it uses the full
  page width instead of a constrained centered box.
- Removed the redundant "Department" column header text above people's
  names (Department is already a toolbar filter).
- Froze the checkbox and name columns (`position: sticky`) so they stay
  visible when scrolling right through the many data columns.
- Added a proxy horizontal scrollbar fixed to the bottom of the viewport
  (`sticky-horizontal-scrollbar.tsx`), synced bidirectionally with the
  table's real scroll position, so it's reachable without scrolling back up
  - scoped only to the Team Overview table via a `.team-table-scroll-
  container` class, not the shared table component. The table's native
  scrollbar (which a past session had deliberately flipped to sit above the
  header) is now hidden in favor of this one, via a scoped CSS rule in
  `globals.css`.
- Removed Board, CEO, and CFO from the Department filter dropdown's option
  list (they still display normally in the table; just not selectable as a
  filter).
- Reordered everyone in the Operations department by role seniority -
  Manager, then Expedition Lead, then Boat Captain, then Land Support, then
  everyone else alphabetically - via a new `ROLE_PRIORITY_ORDER` tie-break
  in `sortByDepartment`.

### Name display and Nickname field
- The compact table view now shows just a first name + surname instead of
  full given names, and substitutes a person's nickname for their first name
  when they have one.
- Nickname is now a proper dedicated `nickname` column (not parsed out of
  the `name` field's old "(Nickname)" notation) - a one-off backfill split
  the 14 people who had that notation into clean `name` + `nickname` values.
  Personal Information gained editable NAME, SURNAME, and NICKNAME text
  boxes (previously name/surname weren't editable there at all); the
  Nickname row is simply omitted in view mode for people who don't have one,
  rather than showing "Not Added Yet" like other fields.
- Fixed a search-box bug introduced along the way: searching a plain "First
  Last" name (e.g. "Steve Boyes") was silently returning zero results
  because of a double-space bug when building the searchable string for
  people without a nickname.

### Driver interface home-screen icon fix
- The icon shown when saving `/driverinterface` to a phone's home screen had
  a pre-rounded "card" mockup baked into its source image's pixels (a light
  grey backdrop behind an already-rounded white square). iOS applies its own
  rounding on top of whatever image it's given, so the result was a small
  rounded icon floating inside a larger square with visible grey in the
  corners. Recolored the backdrop to solid white (matching the true canvas
  corners) and regenerated `icon.png`/`apple-icon.png` from that cleaned,
  edge-to-edge source.

### Tyre Log mileage bug fix
Diagnosed and fixed a real bug: logging a tyre (Driver Interface > Log
Tyres) was overwriting a vehicle's Fleet Overview "Mileage" column, which
should only ever be updated by a Service Invoice or a Checklist submission.
Root cause was in the shared `recordMileageAndRefreshVehicle` helper
(`src/lib/mileage.ts`) - it always refreshed `vehicles.currentMileage` to
whatever mileage_history row was most recently inserted, regardless of
source. Fixed by returning early (after still recording the history row,
which the tyre log summary's "distance covered since logged" figure needs)
whenever the source is "Tyre Log".

Found and corrected the resulting bad data on two real vehicles whose
`currentMileage` had been overwritten by a stale tyre log entry:
- **JYX386EC**: showed 5,000 km, corrected to 118,084 km (its real latest
  App Checklist reading).
- **KHL273EC**: showed 77,834 km, corrected to 77,843 km (a 9km
  discrepancy).

A third vehicle (KJJ406EC) also had a Tyre Log entry as its most recent
mileage_history row, but the value happened to already match its real
latest App Checklist reading, so no correction was needed there.

As a precaution while investigating, the two `checkAndSendServiceDueAlert`
call sites (in `dashboard/actions.ts` and `checklist/actions.ts`) were
temporarily commented out so no service-due emails could fire against the
corrupted mileage baseline, then restored once the code fix landed and the
bad data was corrected.

Verified the fix end-to-end with a disposable scratch vehicle: submitted a
tyre log with a wildly different mileage than the vehicle's recorded
current mileage, confirmed `vehicles.currentMileage` stayed unchanged while
`mileage_history` correctly gained the new Tyre Log row, then deleted the
scratch vehicle and its history row.

## Key Files Affected

- **Schema/migrations**: `src/db/schema.ts` (added `workContractSignedDate`/
  `workContractFileKey`/`workContractFileName`, `rescueCoExpiryDate`/
  `rescueCoPlan`/`rescueCoDuration` + two new enums, `divvyCardExpiryDate`,
  `wildmedixRefresherDueDate`, `nickname`), migrations `0027`-`0031`.
- **New Team Overview components**: `src/components/work-contract-dialog.tsx`,
  `rescue-co-dialog.tsx`, `divvy-card-dialog.tsx`, `sticky-horizontal-
  scrollbar.tsx`.
- **New lib helpers**: `src/lib/team-contracts.ts`, `src/lib/expiry-status.ts`,
  `src/lib/team-names.ts`.
- **Team Overview core**: `src/components/team-table.tsx` (extensive -
  column set, sticky columns, sort modes, role priority, name display),
  `src/components/personal-info-dialog.tsx` (Name/Surname/Nickname fields),
  `src/components/sortable-column-head.tsx` (added `className` passthrough),
  `src/hooks/use-column-order.ts` (fixed a stale-cache bug where the column
  order snapshot didn't invalidate when the column set itself changed in
  code), `src/app/(protected)/team/actions.ts`,
  `src/app/(protected)/team/page.tsx`, `src/app/api/team-contracts/[id]/route.ts`.
- **Data import**: `src/db/seed-wildmedix.ts`, `package.json` (`db:seed:wildmedix`
  script).
- **Styling**: `src/app/globals.css` (scoped scrollbar-hiding rule).
- **Icon fix**: `src/app/driverinterface/icon.png`, `apple-icon.png`.
- **Tyre Log mileage bug**: `src/lib/mileage.ts` (the actual fix).

## What Comes Next

- Wildmedix still needs its own update form (currently read-only, populated
  only via the one-off seed script) - explicitly planned as a follow-up.
- TIC and SWIFT columns are still header-only placeholders with no data
  source.
- Six people flagged during the Wildmedix import were left unresolved and
  may need a decision: **Maans Booysen** has a completed course in the
  spreadsheet but no match in the current team roster; **Joe Cutler**'s
  refresher-due date is marked "?" (unknown) in the source sheet; and five
  people (Casper Du Plessis, Benard Chongo, Lars Diekmann, Aquila Erskine,
  Matt Sousa) have a scheduled-but-not-yet-completed course, so no
  refresher date was set for them.
