---
created_at: '2026-11-24T20:04:25.519785'
username: johan_twp
---
Work Log - Offline checklists, GPS location, mileage range checks, dashboard text edits, and several fleet data corrections

## Overarching Goals

Make the driver app (the user's name for the driver interface, `/driverinterface` - see the harness memory) usable in the field: GPS-derived checklist location, protection against odometer typos, no mileage prompt on Report Issue, and above all checklists that can be filled in and submitted with no signal and send themselves once the phone is back on network. Alongside that: staff-side conveniences on the Fleet Overview (free-text Location and Latest Driver) and fixing several vehicles whose mileage / Next Service had been corrupted by bad entries.

## What Was Accomplished

### Harness maintenance (session start)
The daily auto-update (`8d73b46`) again exactly reverted the UTF-8/check-runs fix set. Restored via `git checkout 9e4b5b8 -- <13 files>`, committed as `6306049`. The Claude auto-memory note for this regression now documents this one-step restore.

### Deploy 1 (mid-session, commit `3ed28ba`, dev = test = main)
Everything below up to "Offline checklists" shipped in this deploy.

### Fixed a production bug from the previous session
Last session's PowerShell `Get-Content`/`WriteAllText` edit of `vehicles-table.tsx` and `trailers-table.tsx` read them as ANSI and wrote UTF-8, double-encoding the `-` (em dash) placeholder into `â€”` in 9 places - this was live in production. Repaired with a Python UTF-8 replace. **Lesson: never round-trip source files through Windows PowerShell 5.1 `Get-Content` without `-Encoding utf8`; use the Edit tool or Python.**

### Dashboard: free-text Location and Latest Driver
`src/components/edit-text-dialog.tsx` (replaces `location-dialog.tsx`): a shared click-to-edit text box, exported as `LocationDialog` and `DriverDialog`, used in both fleet tables. New server actions `updateVehicleLocation` / `updateVehicleDriver` (driver capped at 100 chars, the column size). `refreshLatestDriverAndLocation` (checklist-delete rollback) now takes `{ deletedDrivers, deletedLocations }` and only rebuilds a field while the vehicle still shows a value one of the deleted checklists set, so manual edits survive a later checklist deletion.

### GPS location on the checklist
`src/components/use-device-town.ts` gets the device position (coarse, rounded to ~1 km) and calls `lookupTown` (`src/app/checklist/location-actions.ts`): GeoNames `findNearbyPlaceName` (true nearest town, needs `GEONAMES_USERNAME`) falling back to OpenStreetMap Nominatim (area name - exact in towns, district in the bush), returning "Town, Country" (DRC naming mapped to the app's `COUNTRY_OPTIONS`). The location is read-only for drivers; the country dropdown only appears when the location can't be detected. Coordinates are never stored.

### Mileage range check everywhere a mileage is entered
`src/lib/mileage-validation.ts` `mileageRangeError(entered, lastRecorded)`: rejects below the last recorded mileage or more than 20,000 km above it (skipped when the vehicle has no mileage yet). Message (user's wording): "The last recorded mileage for this vehicle is X km, please recheck your mileage and try again." Applied client-side (instant, before photo uploads) and server-side in Log Service, Tyre Log (per tyre), the vehicle checklist (checked on step 1), and staff invoice uploads (New invoices only - Old ones are historical). The staff invoice dialog now shows server error messages instead of a generic "Upload failed."

### Report Issue no longer asks for mileage
Removed from the form and `submitVehicleIssue` (which therefore no longer moves the Mileage column). The driver app's Issue History now shows an odometer per entry: the issue's own mileage (older issues), the checklist's mileage (checklist flags), or an estimate `~N km` from the latest App Checklist / Service Invoice reading on or before the issue (new issues). Trailers show none.

### Offline checklists (deploy 2, this commit)
- **Service worker** `public/sw.js` (hand-written; Serwist needs webpack, project uses Turbopack). Registered in production only by `service-worker-registration.tsx`. Caches only `/driverinterface` and `/checklist` (network-first, 6 s timeout, saved copy offline), `/_next/static` (cache-first), public assets/icons/Safari PDF, `/_next/image` with fallback to the original file. At install it fetches both pages and pre-caches every `/_next/static` file they reference. Staff pages are never cached. `next.config.ts` serves `/sw.js` with no-cache headers; `proxy.ts` exempts `sw.js` and `api/checklists`.
- **Outbox** `src/lib/checklist-outbox.ts`: every checklist (vehicle + toolkit, photos as Files) is saved to IndexedDB (`twp-driver-app` / `checklist-outbox`) before sending; online it's sent immediately and a rejection is returned to the form; offline it stays queued. `flushOutbox()` sends pending records; 422s become "attention" records. Background Sync (`checklist-outbox` tag) handled in `sw.js` (Android/Chrome) - the IDB format/send logic is mirrored there, keep both in sync.
- **UI** `checklist-outbox-status.tsx` on the driver app and checklist page: "N checklists waiting to send" + Send now; rejected ones show the message, a corrected-mileage box, Resend, and Discard (with inline confirmation). Sends on load, on `online` (+2 s and +10 s), on becoming visible, and every 60 s. `home-screen-reminder.tsx` nudges iPhone Safari-tab users to Add to Home Screen (iOS may wipe site data after 7 days unused otherwise).
- **Server** `src/app/api/checklists/route.ts`: stable endpoint (server action IDs change per deploy). Fields prefixed `vehicle.` / `toolkit.`; 200 ok / 422 validation message / 500 generic (internals not echoed) - unique-violation races reported as success. `submitVehicleAndToolkitChecklist` now dedupes on `clientSubmissionId` before validating (skips already-recorded halves, no repeat alert email), stores `submittedAt` from the phone's `filledAt` (only if within -90 days / +1 day), and looks the town up from `latitude`/`longitude` when only a GPS position came with it.
- **Migration** `0043_add_checklist_client_submission_id` (nullable `client_submission_id` + unique index on `vehicle_checklists` and `toolkit_checklists`) - applied to the shared DB by the user (the agent was blocked from running it).
- **Tested** end-to-end with Playwright against a production build on :3100 using scratch vehicles (all deleted): offline open + navigation, offline GPS, offline submit, banner, reconnect send, duplicate delivery recorded once, town looked up on arrival, fill-in time kept, mileage rejection -> correct -> Resend, and a normal online submission. Quirk: pages opened while Playwright's offline mode is on report `navigator.onLine === true`, so no `online` event fires on reconnect - the test dispatches it manually.

### Fleet data corrections (live DB)
- **KBB804EC**: Next Service 123,495 -> **118,516** (an April service invoice had been uploaded on 4 Sep, before the New/Old toggle existed, with the then-current odometer, resetting Next Service). Invoice record #171 left as-is. Audit of all vehicles found no other current Next Service affected.
- **KJJ406EC**: a driver-app Log Service today recorded 6,939 km (typo) - corrected to **69,393** on service log #202, mileage history #223 and the vehicle; Next Service **79,393**.
- **JYX386EC**: deleted today's duplicate Log Service #201 (plus mileage row #222 and its two S3 photos).

## Key Files Affected

- New: `public/sw.js`, `src/app/api/checklists/route.ts`, `src/app/checklist/location-actions.ts`, `src/lib/checklist-outbox.ts`, `src/lib/mileage-validation.ts`, `src/components/checklist-outbox-status.tsx`, `src/components/service-worker-registration.tsx`, `src/components/home-screen-reminder.tsx`, `src/components/use-device-town.ts`, `src/components/edit-text-dialog.tsx` (renamed from `location-dialog.tsx`), `drizzle/migrations/0043_add_checklist_client_submission_id.sql`.
- Changed: `src/db/schema.ts`, `src/app/checklist/actions.ts`, `src/app/checklist/page.tsx`, `src/app/driverinterface/actions.ts`, `src/app/driverinterface/page.tsx`, `src/app/(protected)/dashboard/actions.ts`, `src/components/vehicle-checklist-form.tsx`, `log-service-dialog.tsx`, `tyre-log-dialog.tsx`, `report-issue-dialog.tsx`, `service-history-dialog.tsx`, `vehicle-overview-dialog.tsx`, `driver-interface-menu.tsx`, `vehicles-table.tsx`, `trailers-table.tsx`, `src/lib/latest-driver-location.ts`, `src/env/server.ts` (`GEONAMES_USERNAME`), `src/proxy.ts`, `next.config.ts`.

## Errors and Barriers

- GeoNames answers "user does not exist" for `Johan_TWP` - the account still needs its confirmation email clicked and free web services enabled. Until then the OpenStreetMap fallback is used. The user also pasted their GeoNames password in chat - advised to change it (only the username is needed).
- OpenStreetMap's Overpass API found the right nearest town but took 39 s then 502'd - unusable for drivers; abandoned in favour of GeoNames.
- Claude Code's permission classifier blocked the agent from (a) applying the migration to the shared DB and (b) the first attempt at a Playwright test that submitted to it; the user ran the migration and then approved the scratch-vehicle test.
- Android background sync could not be exercised in headless Chromium; only the open-app send path is verified. Nothing has been tested on a real phone yet (service workers require https, so this needs production).

## What Comes Next

- **Test on real phones after this deploy**: one Android, one iPhone (added to home screen) - open the driver app once with signal, then airplane mode -> open Checklists -> submit -> airplane mode off. Check it lands on the Fleet Overview with the right town.
- Each driver must open the driver app once with signal after this deploy before it works offline.
- Add `GEONAMES_USERNAME=Johan_TWP` to Dokploy env vars once the GeoNames account is activated (production otherwise uses the OpenStreetMap fallback).
- Agreed follow-up: put Report Issue, Log Service, Log Tyres and IBDF/TIP/Carnet through the same outbox so every driver-app form works offline.
- Check the Dokploy build for this deploy.
- KKV268EC shows overdue by ~3,846 km with no recent service on record - user to confirm whether it's genuinely overdue or a service wasn't uploaded.
- The service worker's static-file cache is never pruned (old build files accumulate a little per deploy); bumping `CACHE` in `sw.js` clears it if it ever matters.
