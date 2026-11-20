---
created_at: '2026-11-17T12:09:11.616791'
username: johan_twp
---
Work Log - Checklist-delete rollbacks, service alert threshold, staff Report Issue, frozen Registration column, manual location edit

## Overarching Goals

Make deleting a mistaken checklist fully undo its side effects on the vehicle, correct one real case of that (KHL262EC), tune the service-due alert, and add a few staff conveniences to the Fleet Overview (report an issue from the Issues dialog, keep the registration visible while scrolling, edit a vehicle's location by hand).

## What Was Accomplished

### Harness maintenance (session start)
The daily harness auto-update (commit `adf82e3`) again reverted exactly the 13 files fixed in `456c759` (UTF-8 encoding + check-runs tolerance). Restored them with `git checkout 456c759 -- <files>` and committed as `9e4b5b8`. Recurrence #7+.

### Mailing list
Asked to re-add kim@/lars@ to the Checklists mailing list - they were already there (johan@, kim@, lars@). No change made.

### Deleting a checklist now rolls back mileage
`deleteChecklists` previously deleted the checklist but left its `mileage_history` row, so the Mileage column kept the deleted checklist's reading. Checklists have no FK to their mileage row, so the row is matched by the values `submitVehicleChecklist` writes: same `vehicleId`, `source = 'App Checklist'`, `mileageRecorded = checklist.mileage`, `dateRecorded = checklistDate::timestamp`. Verified every one of the 53 existing checklists has at least one match (6 have identical duplicates, where removing any is equivalent). After removing the row, `currentMileage` is recomputed from the latest remaining entry by id, **excluding `Tyre Log`** (matching the existing rule that tyre logs never move the Mileage column). If a later service/checklist exists, its value correctly stays.

### Deleting a checklist now rolls back Latest Driver and Location
There's no history table for `landSupportName`/`currentLocation`, so `refreshLatestDriverAndLocation` rebuilds them from remaining records. The only writers are: vehicle checklists (vehicle + towed trailer, both fields), Report Issue and Log Service (driver only), and now the manual location dialog (location only).
- Driver = newest of remaining checklist (as vehicle or towed trailer) / issue (`reportedAt`) / driver service log (`createdAt`); cleared if none.
- Location = newest remaining checklist with a non-null location - but **only rebuilt while the vehicle still shows a location one of the deleted checklists set**. This protects manual edits and imported locations (e.g. KJC409EC's "Botswana" from the original import, which no checklist ever set).
- Both the vehicle and any towed trailer of each deleted checklist are refreshed, inside the same transaction as the delete and mileage rollback.
- Sanity check: recomputing all 20 active assets reproduced current values for 18; the two differences were KHL262EC (stale from an earlier deletion, fixed below) and KJC409EC (imported location, now protected).

### KHL262EC data correction (live DB)
A checklist mistakenly submitted on 15 Nov 2026 (driver "Mike ross", location "Tanzania", 84,169 km - likely meant for KHL273EC) had been deleted before the rollback existed. Restored in one guarded transaction: deleted orphan `mileage_history` row #198, `currentMileage` 84,169 -> 67,422, `landSupportName` -> "Tiaan", `currentLocation` -> "South Africa", `serviceAlertSentForMileage` 72123 -> null (the bogus reading had triggered a "service due" email; the real alert will now fire correctly). No trailer or toolkit checklist was involved.

### Service-due alert threshold
`SERVICE_DUE_THRESHOLD_KM` 1500 -> 2500 in `fleet-alerts.ts`. Email fires when remaining km < 2500, once per service interval. Note the dashboard's orange Next Service badge is separately at <= 3000 km.

### Report Issue from the Fleet Overview Issues dialog
`ReportIssueDialog` now takes either `fleet` (driver interface, shows the vehicle dropdown) or a fixed `vehicle` (hides the dropdown, title shows the vehicle). It calls `router.refresh()` after a successful submit. `IssueHistoryDialog` got `callsign`/`assetType` props and a red-outlined "Report Issue" button above "View Issues History", for both vehicles and trailers. Uses the same `submitVehicleIssue` action, so it updates mileage/Latest Driver and emails the Issues mailing list exactly like the driver version.

### Frozen Registration column (vehicles table)
The Registration column is always rendered first (regardless of saved drag order) and is `sticky left-0 z-20 border-r bg-background`, same technique as Team overview names. Callsign was initially frozen too, then un-frozen at the user's request.

### Manual location edit
Clicking a Location cell (vehicles and trailers tables) opens `LocationDialog`: same `COUNTRY_OPTIONS` dropdown + "Other" free text as the driver checklist, prefilled from the current value. New authenticated server action `updateVehicleLocation(vehicleId, location)`.

## Key Files Affected

- `.agent_core/harness/...` (13 files) - UTF-8/check-runs fixes reapplied (`9e4b5b8`).
- `src/lib/mileage.ts` - new `removeChecklistMileageAndRefreshVehicle`; extracted `refreshVehicleMileage` (now excludes `Tyre Log`), reused by `recordMileageAndRefreshVehicle`.
- `src/lib/latest-driver-location.ts` (new) - `refreshLatestDriverAndLocation(tx, vehicleId, { deletedLocations })`.
- `src/app/(protected)/dashboard/actions.ts` - `deleteChecklists` now runs delete + mileage rollback + driver/location rebuild in one transaction; new `updateVehicleLocation`.
- `src/lib/fleet-alerts.ts` - threshold 2500.
- `src/components/report-issue-dialog.tsx` - `fleet` | `vehicle` props, refresh after submit.
- `src/components/issue-history-dialog.tsx` - Report Issue button, `callsign`/`assetType` props.
- `src/components/location-dialog.tsx` (new).
- `src/components/vehicles-table.tsx` - frozen Registration column, LocationDialog, new IssueHistoryDialog props.
- `src/components/trailers-table.tsx` - LocationDialog, new IssueHistoryDialog props.

## Errors and Barriers

- None of the dashboard UI changes (Report Issue button, frozen column, location dialog) were visually verified in a browser - no staff credentials available to the agent, and a real test issue submission would email Johan/Kim/Lars. Verified via typecheck, lint, and rolled-back DB transaction tests of the server-side logic only.
- Approx. 33 orphaned `App Checklist` mileage rows exist (86 rows vs 53 checklists) from checklists deleted before the rollback existed. KHL262EC was corrected; other vehicles have not been audited.

## What Comes Next

- Eyeball the new dashboard UI in the browser (Report Issue in the Issues dialog, frozen Registration while scrolling, location dialog on both tables) and check the Dokploy build succeeded after this deploy.
- Optionally audit the other orphaned checklist mileage rows - some vehicles may still show mileage/driver/location from previously deleted checklists, like KHL262EC did.
- Kim/Lars/Johan received a bogus "Service due soon" email for KHL262EC on 15 Nov - may want to let them know to ignore it.
- Report Issue updates mileage but does not call `checkAndSendServiceDueAlert`, so a vehicle crossing the 2,500 km line via an issue report gets no alert until its next checklist/service log. Flagged to the user, not changed.
- Frozen Registration column is only on the vehicles table; trailers table could get the same if wanted.
