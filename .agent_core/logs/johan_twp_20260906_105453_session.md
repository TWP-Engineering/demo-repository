---
created_at: '2026-09-06T10:54:53.671112'
username: johan_twp
---
Work Log - Driver interface polish, checklist email overhaul, and unified Issues tracking (Report Issue + checklist flags, with archive/restore)

## Overarching Goals

Continue building out the driver interface and fleet operations dashboard with a series of independently-requested improvements: refine the Log Tyres feature, add a static safety-checklist download, adjust fleet table columns/coloring, restructure the checklist alert email, compress driver-uploaded photos for weak field connections, and - the largest thread - unify "issues" across the app so that both driver-reported problems (Report Issue) and checklist "Not OK" items are tracked, viewable, resolvable, and archivable in one consistent place on both the driver interface and the staff Fleet Overview.

## What Was Accomplished

### Harness maintenance (session start)
Onboard crashed again with the recurring `UnicodeEncodeError` (cp1252 console) - the harness's daily auto-update had again reverted the UTF-8 fixes in `.agent_core/harness/main.py` and `.agent_core/harness/src/commands/onboard/output.py`. Reapplied both (this is now a well-established recurring regression across many sessions).

### Log Tyres: spare wheels
Added two new loggable positions, "Spare Wheel 1" and "Spare Wheel 2", rendered as half-height rectangles below the existing 2x2 front/back grid (`src/lib/tyres.ts`, `src/components/tyre-log-dialog.tsx`). The "Use for all 4 tyres" duplicate-fill action deliberately still only targets the 4 fitted-tyre positions, not the spares. Also expanded `TYRE_CONDITION_OPTIONS` from "New"/"Used" to "New" / "Used - but still good" / "Needs replacement soon" (shared with the older, currently-hidden front/rear tyre tracker).

### TWP Safari Checklist download
Added a static PDF (`public/twp-safari-checklist.pdf`) with a black "TWP Safari Checklist" download button in the driver interface's Documents view (`driver-interface-menu.tsx`). Found and fixed a real bug this surfaced: `src/proxy.ts`'s auth matcher didn't exclude the new PDF path, so an unauthenticated driver would have been silently redirected to login instead of getting the file.

### Trailers table parity and fixes
Hid Police Clearance/AA Carnet/Insurance columns (`HIDDEN_COLUMNS`, same pattern as the Vehicles table). Added a "Latest Driver" column, and fixed `submitVehicleChecklist` (`src/app/checklist/actions.ts`) so towing a trailer during a Vehicle Checklist now updates the trailer's `landSupportName` too (previously only `currentLocation` was propagated).

### Report Issue: Minor/Major severity
Added a Minor/Major toggle above the vehicle dropdown in `report-issue-dialog.tsx`. Major reveals Location, an auto-populated Date & Time field, and a "Motor Vehicle Accident" checkbox. New migration `0040` added `severity`, `location`, `incident_at`, `is_motor_vehicle_accident` to `vehicle_issues`. Surfaced in the staff Issue dialog (MAJOR badge + details) and in the alert email (subject prefixed "MAJOR ISSUE").

### Next Service column: Service vs Repair, New vs Old invoice
Fixed a real bug: selecting "Repair" (vs "Service") was still resetting `nextServiceDueMileage` - now only "Service" updates it, in both the driver-facing Log Service action and the staff Maintenance History upload (`dashboard/actions.ts`, `driverinterface/actions.ts`). Later added a second, independent "New"/"Old" invoice toggle to the staff Maintenance History dialog (`service-history-dialog.tsx`) - "Old" (backdated/historical invoices) skips updating both Mileage and Next Service entirely, while still recording the invoice itself. Also widened that dialog (`sm:max-w-2xl`) and gave the Mileage field a guaranteed `min-w-[7ch]` so it can't get squeezed unreadably narrow.

### Photo compression for weak field connections
New `src/lib/image-compression.ts`: client-side canvas-based downscale (1600px long edge) + JPEG re-encode (quality 0.75), with a same-or-smaller-file safety check and silent fallback to the original on any failure. Wired into every driver-facing photo upload: Report Issue, Vehicle/Toolkit Checklist "Add Photos" and the windshield-crack photo, Log Service's invoice/service-book photos, and the IBDF/TIP document photo. Verified with a worst-case 12MB synthetic (near-incompressible) photo - still shrank to ~770KB (94% reduction) purely from the resolution downscale.

### Checklist alert email overhaul
Previously two separate emails were sent per combined Vehicle+Toolkit Checklist submission. Refactored `src/app/checklist/actions.ts` (extracted `insertVehicleChecklist`/`insertToolkitChecklist` helpers, no longer emailing themselves) plus a new `submitVehicleAndToolkitChecklist` combined action that sends exactly one email with both sections. `src/lib/checklist-alerts.ts` and `checklist-alert-email.tsx` reworked: item labels are now bold, comments are plain text, "Not Confirmed OK" shortened to "Not OK" and shown in red. Email title changed to a short `"Pre-Expedition Checklist - REG"` / `"Post-Expedition Checklist - REG"` / `"Toolkit Checklist - REG"` format (was a long "X flagged - REG" string). Verified twice: a dry render (`@react-email/render`, no network) confirmed formatting, then one real end-to-end submission through the actual `/checklist` form - confirmed via a temporary debug hook (removed afterward) that exactly one email sent, with a real Resend message ID, to only `johan@thewildernessproject.org` (kim@/lars@ were temporarily removed from the Checklists mailing list by the user for this test and still need to be re-added).

### Unified Issues tracking (the largest thread)
- New shared helper `src/lib/checklist-flags.ts`: `buildChecklistFlagsByVehicle()` turns "Not OK" Vehicle Checklist items (excluding 10 routine checks - battery, tyres, oil/cooling/brake fluid, windscreen water, and 4 bolt-tightening items - plus toolkit checklist items entirely) into per-vehicle entries, correctly attributing trailer-section items to the towed trailer rather than the tow vehicle. Used by both the driver interface and the staff dashboard, replacing duplicated inline logic.
- Driver interface: added an "Issue History" button (clock icon, positioned between Log Tyres and Report Issue) showing all-time history (issues + checklist flags, all statuses) with a "From Date" filter, newest-first.
- Staff Fleet Overview "Issues" column: now merges Report Issue submissions with checklist flags (previously Report Issue only). The column header now shows an AlertTriangle icon (matching Report Issue) instead of the word "Issues". The badge itself now shows the **count** of unresolved issues (not the latest issue's text) - pink when count > 0, green "0" when there are none outstanding. Resolving/restoring an issue changes the count immediately via `router.refresh()`.
- **Resolve extended to checklist items, with archive/restore**: migration `0041` added `resolved_at` to `vehicle_checklist_items` (mirroring the existing column on `vehicle_issues`). New actions `resolveChecklistItems`/`restoreVehicleIssues`/`restoreChecklistItems`. Resolving now archives rather than hides permanently: a "View Issues History" button at the bottom of the Issues dialog opens a nested dialog listing everything resolved (both kinds, newest-first), each with its own "Restore" button that moves it back to the unresolved list.
- Checklist-sourced entries in the Reported Issues dialog now also show mileage (from that checklist submission's recorded mileage), matching Report Issue entries - previously only date and driver name were shown.

### IBDF/TIP expiry coloring
Changed the warning threshold for IBDF/TIP badges specifically from the shared 30-day window to 6 days (orange inside the final week, red once expired) via the existing parameterized `expiryBadgeClassName(expiry, thresholdDays)` helper - License Disc's 30-day threshold elsewhere is untouched.

## Key Files Affected

- **New**: `src/lib/image-compression.ts`, `src/lib/checklist-flags.ts`, `src/components/vehicle-overview-dialog.tsx`, `public/twp-safari-checklist.pdf`, migrations `0040_add_issue_severity.sql`, `0041_add_checklist_item_resolved_at.sql`.
- **Schema**: `src/db/schema.ts` (`issueSeverityEnum`; `vehicle_issues.severity/location/incident_at/is_motor_vehicle_accident`; `vehicle_checklist_items.resolved_at`).
- **Tyres**: `src/lib/tyres.ts`, `src/components/tyre-log-dialog.tsx`, `tyre-log-summary-dialog.tsx`.
- **Driver interface shell**: `src/components/driver-interface-menu.tsx`, `src/app/driverinterface/page.tsx`, `src/proxy.ts`.
- **Report Issue**: `src/components/report-issue-dialog.tsx`, `src/app/driverinterface/actions.ts`, `src/lib/issue-alerts.ts`, `src/emails/templates/issue-report-email.tsx`.
- **Checklist actions/email**: `src/app/checklist/actions.ts`, `src/lib/checklist-alerts.ts`, `src/emails/templates/checklist-alert-email.tsx`, `src/components/vehicle-checklist-form.tsx`.
- **Maintenance History**: `src/components/service-history-dialog.tsx`, `src/app/(protected)/dashboard/actions.ts`.
- **Issues tracking**: `src/components/issue-history-dialog.tsx` (major rewrite), `src/components/vehicles-table.tsx`, `src/components/trailers-table.tsx`, `src/app/(protected)/dashboard/page.tsx`.
- **IBDF/TIP**: `src/components/cross-border-documents-dialog.tsx`.
- **Photo compression call sites**: `src/components/log-service-dialog.tsx`, `src/components/add-cross-border-document-dialog.tsx`.

## Errors and Barriers

- **Staff dashboard login became persistently unreliable partway through the session** - `authClient.signIn.email` intermittently returns `400 INVALID_EMAIL` for the correct, unchanged admin credentials, with no obvious pattern (a couple of early attempts succeeded, then it failed consistently across many later attempts spanning a long stretch of the session, unrelated to any specific code change). Initially suspected as auth rate-limiting from repeated scripted sign-ins, but it didn't clear after multiple long waits, so it looks more like a real, unresolved issue. No auth-related code was touched this session. As a result, several staff-dashboard-only UI changes late in the session (Issues column count/icon/color, archive/restore dialog, mileage in checklist entries) could not be visually confirmed in the browser - they were instead verified via direct database/logic checks (confirmed correct data behavior) and typecheck/lint, but not with an actual screenshot of the rendered dialog. Worth investigating directly.
- The dev server (external, already running at session start) died on its own mid-session for unknown reasons; a replacement was started and left running in the background.

## What Comes Next

- **Investigate the staff dashboard login failures** described above - this is blocking visual QA of dashboard-only features and may affect the user directly, not just automated testing.
- **Re-add kim@thewildernessproject.org and lars@thewildernessproject.org to the Checklists mailing list** (Fleet Overview -> Mailing List) - they were temporarily removed to safely test the checklist alert email changes and were not restored.
- Several dashboard-only changes from later in the session (Issues column redesign, archive/restore, mileage-in-checklist-entries) have not been eyeballed in the real browser UI due to the login issue above - worth a quick manual check next session.
- Nothing from this session has been deployed - all of it is on `dev`, plus migrations `0040`-`0041` applied directly to the shared dev database that `test`/`main` also read from.
