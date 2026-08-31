---
created_at: '2026-08-31T14:04:38.883206'
username: johan_twp
---
Work Log - Issue reporting, mailing list management, IBDF/TIP documents, checklist photo attachments, and driver interface polish

## Overarching Goals

Continue building out the fleet operations dashboard and driver-facing interface. This session added a full "report a vehicle issue" workflow end-to-end (report -> email alert -> resolve), moved fleet alert email recipients from a static env var to a UI-managed per-trigger mailing list, added driver-submitted IBDF/TIP border-document tracking with expiry/driver/photo, added general multi-photo attachments to both checklists, and did a series of driver interface visual polish passes (icon alignment/sizing, button centering, reordering, colors, camera capture).

## What Was Accomplished

### Harness maintenance (session start)
Onboard crashed again with `UnicodeEncodeError` (cp1252 console) - the harness's daily auto-update had silently reverted the UTF-8 fixes from prior sessions in `.agent_core/harness/src/commands/onboard/output.py` and `.agent_core/harness/main.py`. Reapplied both fixes (committed as `16cc2e0` and `7cc55dc`). This is the third time this exact regression has recurred after a harness auto-update; still worth landing upstream if that template repo is maintained here.

### Report Issue feature
- New "Report Issue" button (pastel red, `AlertTriangle` icon) on the Driver Interface, opening a dialog: Vehicle/Trailer dropdown, Driver Name, Vehicle Mileage (hidden for trailers), Issue Description.
- New `vehicle_issues` table; submitting inserts a row, updates the vehicle's official Mileage column via a new `'Issue Report'` mileage source (unlike Tyre Log, which deliberately does not), and updates the vehicle's `landSupportName` ("Latest Driver" column) from the entered driver name - added in a follow-up request to match how Vehicle Checklist submissions already behave.
- Emails `kim@`/`lars@thewildernessproject.org` on submission via a new `sendIssueReportEmail` (`src/lib/issue-alerts.ts`) and template (`src/emails/templates/issue-report-email.tsx`).
- New "Issues" column on both Vehicles and Trailers tables (right of "Location"), showing the latest issue's description as a clickable badge; empty state renders "No issues".

### Mark as Resolved
- Added `resolvedAt` (nullable timestamp) to `vehicle_issues` - a soft-resolve, not a delete, so the record is kept but filtered out of the Fleet Overview.
- The Issues dialog (`issue-history-dialog.tsx`) gained per-row checkboxes; selecting one or more surfaces a "Mark as Resolved (N)" button that calls a new `resolveVehicleIssues` server action. The dashboard query now only fetches unresolved issues, so resolving removes them from both the dialog and the column in one action.

### Mailing List (per-trigger email recipients)
- Replaced the old single `FLEET_ALERT_EMAILS` env var with a DB-backed system: new `alert_recipients` table (`trigger_type` enum: Checklists / Issues / License Discs / Service Due, `email`), and `getAlertRecipients(trigger)` (now async, queries the table) replacing the old sync `getFleetAlertRecipients()`. Updated all four email call sites (`checklist-alerts.ts`, `issue-alerts.ts`, `fleet-alerts.ts` x2).
- One-off seed script (`src/db/seed-alert-recipients.ts`, `npm run db:seed:alert-recipients`) migrated the existing `FLEET_ALERT_EMAILS` value (kim@/lars@) into all four trigger types, so behavior was unchanged at cutover.
- New "Mailing List" button on the Fleet Overview header (next to "Archived"), opening a dialog with one section per trigger type, each with its own add/remove-email UI (`mailing-list-actions.ts`, `mailing-list-dialog.tsx`).
- `FLEET_ALERT_EMAILS` env var is now vestigial for the running app - only the seed script still reads it, documented as such in `env/server.ts`.

### IBDF/TIP documents
- Reused the existing `documentTypeEnum`'s `'TIP'`/`'IBDF'` values and the `vehicle_documents` table (which already had a one-row-per-type-per-vehicle unique index), adding nullable `expiryDate`/`driverName` columns used only by these two types.
- New "Add IBDF/TIP" driver-interface button/dialog: Vehicle/Trailer select, Document Type (button-select, not a dropdown - changed after initial feedback), Valid Until, Name of Driver on the Document, Photo. Driver-facing `submitCrossBorderDocument` action uploads to S3 and upserts via the existing unique index.
- New "IBDF/TIP" column on both Vehicles and Trailers tables (right after "License Disc"): shows one colored expiry badge per type present (reusing the existing `expiryStatusClassName` urgency-color helper), click opens a dialog with both types' full details and a photo link (reuses the existing staff-authenticated `/api/documents/[id]` route, since it's the same table).

### Checklist "Add Photos" (general multi-photo attachments)
- New `vehicle_checklist_photos` / `toolkit_checklist_photos` tables (separate from the existing single item-specific windshield-crack photo).
- New shared `PhotoAttachments` component (`vehicle-checklist-form.tsx`): an "Add Photos" button that opens the camera directly (`capture="environment"`), plus a distinct "Or choose from gallery" fallback link (two separate hidden file inputs, since `capture` unreliably suppresses the gallery option on some mobile browsers) - added, removable, filename-listed.
- Wired into the Vehicle Checklist step (after the damages textarea) and the Toolkit Checklist step, both in the combined driver wizard and the standalone `ToolkitChecklistForm` (Checklist History entry point). `submitVehicleChecklist`/`submitToolkitChecklist` upload each file to S3 and insert photo rows alongside the checklist.
- New staff-authenticated view routes (`/api/vehicle-checklist-photos/[id]`, `/api/toolkit-checklist-photos/[id]`), and the Checklist History dialog now shows a "Photos" section with view links per submission.

### Camera capture everywhere
Added `capture="environment"` to every genuine photo-only (`accept="image/*"`) upload: the new IBDF/TIP photo, the Vehicle Checklist windshield-crack photo, and the Vehicle Photos dialog. Deliberately left alone the general document uploads that also accept non-image files in practice (License Disc, the generic Documents dialog, Service Invoice, Work Contract) since forcing/implying camera capture there would misrepresent what's actually accepted.

### Driver interface visual polish
Several iterative passes, ending at: all icons sized consistently (`size-7`, tyre PNG resized down from its earlier 36px/9-unit size), icon+label centered as one group per button (an earlier fixed-width-column approach that aligned icons vertically across buttons was reverted after it left visible left-of-center drift on shorter labels), buttons reordered to Documents / Checklists / Add IBDF/TIP / Log Tyres / Report Issue, and colors converged to the original solid forest green for all of Documents/Checklists/Add IBDF/TIP/Log Tyres, with Report Issue kept pastel red for contrast.

### Tyre Log Summary Dialog
Removed the "Mileage Covered" column entirely (direct request) - deleted the `showMileage`/`currentMileage` props and the associated grid column from `tyre-log-summary-dialog.tsx`, and dropped the now-unused props from both call sites (`vehicles-table.tsx`, `trailers-table.tsx`).

## Key Files Affected

- **Schema/migrations**: `src/db/schema.ts`; migrations `0033`-`0037` (`vehicle_issues` + `'Issue Report'` enum value, `resolved_at`, `alert_recipients` + `alert_trigger` enum, `vehicle_documents.expiryDate`/`driverName`, `vehicle_checklist_photos`/`toolkit_checklist_photos`). All applied directly to the shared dev database.
- **Issue reporting**: `src/components/report-issue-dialog.tsx`, `issue-history-dialog.tsx` (new), `src/app/driverinterface/actions.ts` (`submitVehicleIssue`), `src/lib/issue-alerts.ts` (new), `src/emails/templates/issue-report-email.tsx` (new), `src/app/(protected)/dashboard/actions.ts` (`resolveVehicleIssues`).
- **Mailing list**: `src/lib/alert-recipients.ts` (rewritten), `src/lib/checklist-alerts.ts`, `fleet-alerts.ts` (call-site updates), `src/db/seed-alert-recipients.ts` (new), `src/app/(protected)/dashboard/mailing-list-actions.ts` (new), `src/components/mailing-list-dialog.tsx` (new), `src/env/server.ts` (comment update).
- **IBDF/TIP**: `src/components/add-cross-border-document-dialog.tsx`, `cross-border-documents-dialog.tsx` (both new), `src/app/driverinterface/actions.ts` (`submitCrossBorderDocument`).
- **Add Photos**: `src/components/vehicle-checklist-form.tsx` (`PhotoAttachments` component + wiring), `toolkit-checklist-form.tsx`, `checklist-history-dialog.tsx` (photo display), `src/app/checklist/actions.ts` (`uploadChecklistPhotos` helper + both submit actions), new routes `src/app/api/vehicle-checklist-photos/[id]/route.ts`, `src/app/api/toolkit-checklist-photos/[id]/route.ts`.
- **Driver interface polish**: `src/components/driver-interface-menu.tsx` (extensive - icon sizing/alignment, reordering, colors), `src/components/vehicle-photos-dialog.tsx` (camera capture).
- **Fleet Overview**: `src/components/vehicles-table.tsx`, `trailers-table.tsx` (Issues + IBDF/TIP columns), `src/app/(protected)/dashboard/page.tsx` (all new queries/maps), `src/components/tyre-log-summary-dialog.tsx` (Mileage Covered removed).
- **Harness**: `.agent_core/harness/main.py`, `.agent_core/harness/src/commands/onboard/output.py` (UTF-8 fixes reapplied, third recurrence).

## Errors and Barriers

- Stale Turbopack `.next` cache caused real routes (`/driverinterface`, `/api/auth/...`) to 404 after a previous session's dev server was killed uncleanly, leaving an orphaned process still holding the port. Fixed by killing the orphan, clearing `.next`, and restarting clean.
- Transient DB connection `ETIMEDOUT` errors to the remote Postgres host surfaced a couple of times during Playwright verification - resolved on retry each time, consistent with the transient network flakiness noted in an earlier session's log.
- A "line up icons neatly across buttons" fix (fixed-width inner content wrapper, left-aligned) directly conflicted with a later "center as a group" request - the two are mutually exclusive once button labels differ in length. Resolved by dropping cross-button icon-column alignment entirely in favor of true per-button centering, which is what ended up requested anyway.
- User reported the new "Add Photos" button missing on `/checklist`; a fresh Playwright session against the same live dev server showed it rendering correctly, so this was very likely a stale browser tab/cached client bundle on the user's end (the checklist wizard holds all state client-side, so an already-open tab from before the change wouldn't have picked it up without a reload) rather than a real regression - not independently confirmed fixed on the user's device.

## What Comes Next

- Nothing from this session has been deployed - all of it is on `dev` plus migrations `0033`-`0037` applied directly to the shared dev database that `test`/`main` also read from.
- No live end-to-end email test was run for Report Issue (would email kim@/lars@ for fake data) or for a full checklist submission with the new "Add Photos" fields active (with no items checked, it would count as "everything flagged" and also email kim@/lars@) - both are otherwise built on patterns already proven working elsewhere this session (S3 upload, FormData multi-file handling, DB insert shapes).
- `FLEET_ALERT_EMAILS` can be removed from Dokploy's production env vars whenever convenient - the app no longer reads it at runtime, only the one-time `db:seed:alert-recipients` script does, and that seed has already been run against the shared dev database.
- IBDF/TIP keeps only the current document per type per vehicle (upsert, matching the License Disc convention) - there is no history of previously-expired IBDF/TIP documents. Flagging in case a future request wants that history.
- User was mid-session verifying the "Add Photos" fix themselves when this log was requested; worth confirming with them next session whether a hard refresh resolved it.
